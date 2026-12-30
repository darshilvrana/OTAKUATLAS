import fs from "node:fs";
import path from "node:path";
import type { CatalogSourceEntry, PendingReviewEntry, RejectedCandidate } from "../../src/lib/catalog/schema";

const ROOT = process.cwd();
const readJson = <T>(p: string): T =>
  JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8")) as T;

const entries = readJson<CatalogSourceEntry[]>("data/catalog/sources/entries.json");
const taxonomy = readJson<Array<{ slug: string; title: string; group: string }>>("data/catalog/categories/taxonomy.json");
const pending = readJson<PendingReviewEntry[]>("data/catalog/review-queue/pending-review.json");
const rejected = readJson<RejectedCandidate[]>("data/catalog/rejected/rejected.json");
const verif = readJson<{
  results: Array<{
    url: string;
    finalUrl: string | null;
    httpStatus: number | null;
    server: string;
    title: string;
    operationalStatus: string;
    isChallenge: boolean;
    note: string;
    checkedAt: string;
  }>;
}>("data/catalog/manifests/verification-results.json");

const verifMap = new Map<string, (typeof verif.results)[number]>();
for (const r of verif.results) {
  const k = r.url.toLowerCase().replace(/^https?:\/\/(www\.)?/, "").replace(/\/+$/, "");
  verifMap.set(k, r);
}

console.log("=== CATALOG AUDIT ===");
console.log(`Entries: ${entries.length}, Pending: ${pending.length}, Rejected: ${rejected.length}, Verification rows: ${verif.results.length}`);

// Check HTTP (non-HTTPS)
const nonHttps = entries.filter((e) => !e.officialUrl.startsWith("https://"));
console.log(`Non-HTTPS officialUrls: ${nonHttps.length}`, nonHttps.map((e) => `${e.slug}: ${e.officialUrl}`));

// Check duplicate names (case-insensitive)
const byName = new Map<string, string[]>();
for (const e of entries) {
  const k = e.name.toLowerCase().trim();
  const arr = byName.get(k) ?? [];
  arr.push(e.slug);
  byName.set(k, arr);
}
const dupNames = [...byName.entries()].filter(([, v]) => v.length > 1);
console.log(`Duplicate names: ${dupNames.length}`, dupNames);

// Check duplicate domains (including allowlisted hosts)
const byDomain = new Map<string, string[]>();
for (const e of entries) {
  const arr = byDomain.get(e.normalizedDomain) ?? [];
  arr.push(e.slug);
  byDomain.set(e.normalizedDomain, arr);
}
const sharedDomains = [...byDomain.entries()].filter(([, v]) => v.length > 1);
console.log(`Shared domains (${sharedDomains.length}):`, sharedDomains.map(([d, s]) => `${d}: [${s.join(", ")}]`).join(" | "));

// Check boilerplate full descriptions
const boilerplateDesc = entries.filter((e) => e.description.includes("Service classification:"));
console.log(`Templated full descriptions: ${boilerplateDesc.length}/${entries.length}`);

// Check redirects where finalUrl domain differs from officialUrl domain
const crossRedirects = entries.filter((e) => {
  const k = e.officialUrl.toLowerCase().replace(/^https?:\/\/(www\.)?/, "").replace(/\/+$/, "");
  const v = verifMap.get(k);
  if (!v?.finalUrl) return false;
  try {
    const h1 = new URL(e.officialUrl).hostname.replace(/^www\./, "").toLowerCase();
    const h2 = new URL(v.finalUrl).hostname.replace(/^www\./, "").toLowerCase();
    return h1 !== h2;
  } catch {
    return false;
  }
});
console.log(`Cross-host redirects among published (${crossRedirects.length}):`);
for (const e of crossRedirects) {
  const k = e.officialUrl.toLowerCase().replace(/^https?:\/\/(www\.)?/, "").replace(/\/+$/, "");
  const v = verifMap.get(k)!;
  console.log(`  - ${e.slug}: ${e.officialUrl} -> ${v.finalUrl} (${v.httpStatus})`);
}

// Check 72 manual-verification entries grouped by HTTP status / reason
const manual = entries.filter((e) => e.operationalStatus === "MANUAL_VERIFICATION_REQUIRED");
const unchecked = entries.filter((e) => e.operationalStatus === "UNCHECKED");
console.log(`\nManual verification required: ${manual.length}, Unchecked: ${unchecked.length}`);
const byStatus = new Map<string, string[]>();
for (const e of manual) {
  const k = e.officialUrl.toLowerCase().replace(/^https?:\/\/(www\.)?/, "").replace(/\/+$/, "");
  const v = verifMap.get(k);
  const bucket = v ? `${v.httpStatus ?? "ERR"}|${v.isChallenge ? "CHALLENGE" : "OTHER"}|${v.server || "noserver"}` : "NO_ROW";
  const arr = byStatus.get(bucket) ?? [];
  arr.push(e.slug);
  byStatus.set(bucket, arr);
}
for (const [k, slugs] of [...byStatus.entries()].sort((a, b) => b[1].length - a[1].length)) {
  console.log(`  [${slugs.length}] ${k}: ${slugs.join(", ")}`);
}

// Print per-category counts & shortfalls
console.log("\n=== CATEGORY BASELINE ===");
let totalPlacements = 0;
for (const cat of taxonomy) {
  const list = entries.filter((e) => e.categorySlugs.includes(cat.slug as CatalogSourceEntry["categorySlugs"][number]));
  totalPlacements += list.length;
  const shortfall = Math.max(0, 100 - list.length);
  console.log(`  ${cat.slug.padEnd(28)} ${String(list.length).padStart(3)}  (shortfall: ${shortfall})`);
}
console.log(`Total placements: ${totalPlacements}`);
