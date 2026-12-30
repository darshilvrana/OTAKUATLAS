#!/usr/bin/env node
/**
 * OtakuAtlas Phase 13 URL & TLS Reachability Verifier
 *
 * Strictly polite & compliant:
 * - Reads at most the first 64 KB of HTML to extract <title> and meta description.
 * - Never scrapes copyrighted media or chapters.
 * - Never bypasses Cloudflare, Turnstile, CAPTCHAs, robots walls, or logins.
 * - Classifies 403/429/503 challenge responses honestly as MANUAL_VERIFICATION_REQUIRED.
 *
 * Usage:
 *   node scripts/catalog/verify-urls.mjs [input.json] [output.json]
 */

import fs from "node:fs";
import path from "node:path";

const INPUT = process.argv[2] ?? path.join(process.cwd(), "data/catalog/sources/entries.json");
const REVIEW_INPUT = path.join(process.cwd(), "data/catalog/review-queue/pending-review.json");
const OUTPUT = process.argv[3] ?? path.join(process.cwd(), "data/catalog/manifests/verification-results.json");
const CONCURRENCY = 12;
const TIMEOUT_MS = 10000;
const MAX_BODY_BYTES = 65536;

const CHALLENGE_PATTERNS = [
  /just a moment\.\.\./i,
  /attention required!?\s*\|\s*cloudflare/i,
  /verify you are human/i,
  /checking your browser/i,
  /enable javascript and cookies to continue/i,
  /captcha/i,
];

function decodeHtml(str) {
  return str
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function extractMeta(html) {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeHtml(titleMatch[1]).slice(0, 180) : "";

  const descMatch =
    html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) ??
    html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i) ??
    html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']*)["']/i);
  const description = descMatch ? decodeHtml(descMatch[1]).slice(0, 260) : "";

  return { title, description };
}

async function readHead(response) {
  if (!response.body) return "";
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (total < MAX_BODY_BYTES) {
      const { value, done } = await reader.read();
      if (done || !value) break;
      chunks.push(value);
      total += value.byteLength;
      if (total >= MAX_BODY_BYTES) {
        await reader.cancel();
        break;
      }
    }
  } catch {
    // partial read is fine for title detection
  }
  const merged = new Uint8Array(Math.min(total, MAX_BODY_BYTES));
  let offset = 0;
  for (const c of chunks) {
    const remaining = merged.length - offset;
    if (remaining <= 0) break;
    merged.set(c.subarray(0, remaining), offset);
    offset += Math.min(c.length, remaining);
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(merged);
}

async function verifyOne(target) {
  const checkedAt = new Date().toISOString();
  const url = target.officialUrl ?? target.url;
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: {
        "User-Agent": "OtakuAtlas-Directory-Verifier/1.0 (+https://otakuatlas.vercel.app)",
        Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
        "Accept-Language": "en-US,en;q=0.9",
      },
    });

    const html = await readHead(res);
    const { title, description } = extractMeta(html);
    const server = res.headers.get("server") ?? "";
    const cfMitigated = res.headers.get("cf-mitigated") ?? "";
    const isChallenge =
      cfMitigated.toLowerCase().includes("challenge") ||
      CHALLENGE_PATTERNS.some((re) => re.test(title) || re.test(html.slice(0, 6000)));

    let operationalStatus = "MANUAL_VERIFICATION_REQUIRED";
    let note = "";

    if (res.status >= 200 && res.status < 300 && !isChallenge) {
      operationalStatus = "LIVE_VERIFIED";
    } else if (isChallenge || res.status === 403 || res.status === 429 || res.status === 503 || res.status === 401) {
      operationalStatus = "MANUAL_VERIFICATION_REQUIRED";
      note = isChallenge
        ? "Anti-bot / Cloudflare challenge page detected (not bypassed)."
        : `HTTP ${res.status} restricted automated request (not bypassed).`;
    } else if (res.status === 404 || res.status === 410) {
      operationalStatus = "DEAD_OR_PARKED";
      note = `HTTP ${res.status}`;
    } else {
      operationalStatus = "MANUAL_VERIFICATION_REQUIRED";
      note = `Unexpected HTTP ${res.status}`;
    }

    return {
      name: target.name,
      url,
      finalUrl: res.url,
      httpStatus: res.status,
      server: server.slice(0, 60),
      title,
      description,
      operationalStatus,
      isChallenge,
      note,
      checkedAt,
    };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    const isDnsOrDead = /ENOTFOUND|ERR_NAME_NOT_RESOLVED|EAI_AGAIN/i.test(msg);
    return {
      name: target.name,
      url,
      finalUrl: null,
      httpStatus: null,
      server: "",
      title: "",
      description: "",
      operationalStatus: isDnsOrDead ? "DEAD_OR_PARKED" : "MANUAL_VERIFICATION_REQUIRED",
      isChallenge: false,
      note: msg.slice(0, 180),
      checkedAt,
    };
  }
}

async function runPool(items, worker, size) {
  const results = new Array(items.length);
  let cursor = 0;
  async function next() {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, () => next()));
  return results;
}

async function main() {
  const targets = [];
  if (fs.existsSync(INPUT)) {
    const entries = JSON.parse(fs.readFileSync(INPUT, "utf8"));
    for (const e of entries) targets.push({ ...e, sourceFile: "entries" });
  }
  if (process.argv.length <= 2 && fs.existsSync(REVIEW_INPUT)) {
    const pending = JSON.parse(fs.readFileSync(REVIEW_INPUT, "utf8"));
    for (const p of pending) targets.push({ ...p, sourceFile: "pending-review" });
  }

  console.log(`[verify-urls] Checking ${targets.length} URLs (concurrency=${CONCURRENCY}, timeout=${TIMEOUT_MS}ms)...`);
  const results = await runPool(targets, verifyOne, CONCURRENCY);

  const summary = results.reduce(
    (acc, r) => {
      acc[r.operationalStatus] = (acc[r.operationalStatus] ?? 0) + 1;
      return acc;
    },
    {},
  );

  fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
  fs.writeFileSync(
    OUTPUT,
    JSON.stringify({ generatedAt: new Date().toISOString(), total: results.length, summary, results }, null, 2),
    "utf8",
  );
  console.log("[verify-urls] Summary:", JSON.stringify(summary));
}

void main();
