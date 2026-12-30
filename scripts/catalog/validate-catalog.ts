/**
 * OtakuAtlas Phase 13 Catalog Validator & Coverage Report Generator
 *
 * Enforces:
 * - Zod schema validation across entries, rejected ledger, and pending review queue
 * - Exact 22-category taxonomy alignment
 * - Canonical domain & URL deduplication
 * - Duplicate description detection
 * - SFW & rights publication gates (blocks THIRD_PARTY_RIGHTS_UNVERIFIED / REJECTED_NSFW)
 * - Honest per-category shortfall report against target = 100 unique destinations/category
 *
 * Usage:
 *   npx tsx scripts/catalog/validate-catalog.ts
 */

import fs from "node:fs";
import path from "node:path";
import {
  catalogEntrySchema,
  EXACT_22_CATEGORY_SLUGS,
  normalizeCanonicalDomain,
  normalizeCanonicalUrlKey,
  pendingReviewEntrySchema,
  rejectedCandidateSchema,
  type CatalogSourceEntry,
  type PendingReviewEntry,
  type RejectedCandidate,
} from "../../src/lib/catalog/schema";

const ROOT = process.cwd();
const TARGET_PER_CATEGORY = 100;

const readJson = <T>(relPath: string): T =>
  JSON.parse(fs.readFileSync(path.join(ROOT, relPath), "utf8")) as T;

const FORBIDDEN_NSFW_TERMS = /\b(hentai|porn|xxx|nsfw|eroge|nhentai|hanime|rule34|fakku|onlyfans|chaturbate)\b/i;

function main() {
  const taxonomy = readJson<Array<{ slug: string; title: string; group: string }>>(
    "data/catalog/categories/taxonomy.json",
  );
  const rawEntries = readJson<unknown[]>("data/catalog/sources/entries.json");
  const rawRejected = readJson<unknown[]>("data/catalog/rejected/rejected.json");
  const rawPending = readJson<unknown[]>("data/catalog/review-queue/pending-review.json");

  const errors: string[] = [];
  const warnings: string[] = [];

  // 1. Validate exact 22 taxonomy categories
  const taxSlugs = taxonomy.map((t) => t.slug);
  if (taxSlugs.length !== 22) {
    errors.push(`Expected 22 taxonomy categories, found ${taxSlugs.length}.`);
  }
  for (const required of EXACT_22_CATEGORY_SLUGS) {
    if (!taxSlugs.includes(required)) {
      errors.push(`Missing required taxonomy category: ${required}`);
    }
  }

  // 2. Validate canonical entries
  const entries: CatalogSourceEntry[] = [];
  const seenSlugs = new Set<string>();
  const seenIds = new Set<string>();
  const seenNames = new Map<string, string>();
  const seenUrlKeys = new Set<string>();
  const seenDomains = new Map<string, string>();
  const seenShortDescs = new Map<string, string>();

  // Allow explicitly documented shared-platform subpaths (e.g., official game pages under store/portal hosts)
  const SHARED_HOST_ALLOWLIST = new Set([
    "reddit.com",
    "store.steampowered.com",
    "play.google.com",
    "apps.apple.com",
    "youtube.com",
    "itch.io",
    "github.com",
    "discord.com",
    "hoyoverse.com",
    "bandainamcoent.com",
    "square-enix-games.com",
    "nintendo.com",
    "playstation.com",
    "xbox.com",
    "apple.com",
    "nexon.com",
    "kirapo.jp",
  ]);

  let duplicatePreventedCount = 0;

  for (const [idx, raw] of rawEntries.entries()) {
    const parsed = catalogEntrySchema.safeParse(raw);
    if (!parsed.success) {
      errors.push(`Entry #${idx} failed schema: ${parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
      continue;
    }
    const entry = parsed.data;

    if (seenSlugs.has(entry.slug)) errors.push(`Duplicate slug: ${entry.slug}`);
    if (seenIds.has(entry.id)) errors.push(`Duplicate id: ${entry.id}`);
    const normName = entry.name.toLowerCase().trim();
    const priorName = seenNames.get(normName);
    if (priorName) {
      errors.push(`Duplicate display name "${entry.name}" between ${priorName} and ${entry.slug}.`);
    } else {
      seenNames.set(normName, entry.slug);
    }
    seenSlugs.add(entry.slug);
    seenIds.add(entry.id);

    const expectedDomain = normalizeCanonicalDomain(entry.officialUrl);
    if (entry.normalizedDomain !== expectedDomain) {
      errors.push(`Domain mismatch for ${entry.slug}: got "${entry.normalizedDomain}", expected "${expectedDomain}".`);
    }

    const urlKey = normalizeCanonicalUrlKey(entry.officialUrl);
    if (seenUrlKeys.has(urlKey)) {
      duplicatePreventedCount++;
      errors.push(`Duplicate canonical URL key for ${entry.slug}: ${urlKey}`);
    }
    seenUrlKeys.add(urlKey);

    if (!SHARED_HOST_ALLOWLIST.has(expectedDomain)) {
      const prior = seenDomains.get(expectedDomain);
      if (prior) {
        duplicatePreventedCount++;
        errors.push(`Duplicate domain "${expectedDomain}" between ${prior} and ${entry.slug}.`);
      } else {
        seenDomains.set(expectedDomain, entry.slug);
      }
    }

    const normDesc = entry.shortDescription.toLowerCase();
    const priorDesc = seenShortDescs.get(normDesc);
    if (priorDesc) {
      errors.push(`Duplicate shortDescription between ${priorDesc} and ${entry.slug}.`);
    } else {
      seenShortDescs.set(normDesc, entry.slug);
    }

    if (!entry.categorySlugs.includes(entry.primaryCategory)) {
      errors.push(`primaryCategory "${entry.primaryCategory}" missing from categorySlugs on ${entry.slug}.`);
    }

    // Strict General SFW & rights publication gates
    if (entry.publicationDecision === "PUBLISHED") {
      if (entry.rightsStatus === "THIRD_PARTY_RIGHTS_UNVERIFIED") {
        errors.push(`Unverified rights item MUST NOT be PUBLISHED: ${entry.slug}`);
      }
      if (entry.sfwStatus === "REJECTED_NSFW" || entry.sfwStatus === "NEEDS_SFW_REVIEW") {
        errors.push(`Non-SFW-cleared item MUST NOT be PUBLISHED: ${entry.slug}`);
      }
      if (entry.operationalStatus === "DEAD_OR_PARKED") {
        errors.push(`Dead/parked item MUST NOT be PUBLISHED: ${entry.slug}`);
      }
      if (entry.operationalStatus !== "LIVE_VERIFIED") {
        warnings.push(`Published item not yet LIVE_VERIFIED (flagged ${entry.operationalStatus}): ${entry.slug}`);
      }
    }

    if (FORBIDDEN_NSFW_TERMS.test(`${entry.name} ${entry.officialUrl} ${entry.shortDescription}`)) {
      errors.push(`Forbidden NSFW term detected in General entry: ${entry.slug}`);
    }

    entries.push(entry);
  }

  // 3. Validate rejected ledger
  const rejected: RejectedCandidate[] = [];
  for (const [idx, raw] of rawRejected.entries()) {
    const parsed = rejectedCandidateSchema.safeParse(raw);
    if (!parsed.success) {
      errors.push(`Rejected #${idx} failed schema: ${parsed.error.message}`);
      continue;
    }
    rejected.push(parsed.data);
    if (parsed.data.rejectionCode === "DUPLICATE_DOMAIN") {
      duplicatePreventedCount++;
    }
  }

  // 4. Validate pending review queue
  const pending: PendingReviewEntry[] = [];
  for (const [idx, raw] of rawPending.entries()) {
    const parsed = pendingReviewEntrySchema.safeParse(raw);
    if (!parsed.success) {
      errors.push(`Pending #${idx} failed schema: ${parsed.error.message}`);
      continue;
    }
    pending.push(parsed.data);
  }

  // 5. Build category-by-category report across exact 22 categories
  const categoryReport = taxonomy.map((cat) => {
    const slug = cat.slug as (typeof EXACT_22_CATEGORY_SLUGS)[number];
    const inEntries = entries.filter((e) => e.categorySlugs.includes(slug));
    const inPending = pending.filter((p) => p.candidateCategories.includes(slug));
    const inRejected = rejected.filter((r) => r.attemptedCategories.includes(slug));

    const published = inEntries.filter((e) => e.publicationDecision === "PUBLISHED");
    const liveVerified = published.filter((e) => e.operationalStatus === "LIVE_VERIFIED");
    const sfwVerified = published.filter(
      (e) => e.sfwStatus === "SFW_VERIFIED" || e.sfwStatus === "MIXED_WITH_DEFAULT_SFW_FILTER",
    );
    const rightsVerified = published.filter((e) => e.rightsStatus !== "THIRD_PARTY_RIGHTS_UNVERIFIED");

    const distinctDomains = new Set(published.map((e) => e.officialUrl));
    const shortfall = Math.max(0, TARGET_PER_CATEGORY - published.length);

    return {
      slug: cat.slug,
      title: cat.title,
      group: cat.group,
      target: TARGET_PER_CATEGORY,
      totalResearched: inEntries.length + inPending.length + inRejected.length,
      distinctCanonicalPublished: distinctDomains.size,
      operationallyVerified: liveVerified.length,
      sfwVerified: sfwVerified.length,
      rightsVerified: rightsVerified.length,
      pendingReview: inPending.length,
      rejected: inRejected.length,
      published: published.length,
      remainingTo100: shortfall,
      reached100: published.length >= TARGET_PER_CATEGORY,
    };
  });

  const totals = {
    totalCandidatesResearched: entries.length + pending.length + rejected.length,
    uniqueCanonicalEntries: entries.length,
    publishedEntries: entries.filter((e) => e.publicationDecision === "PUBLISHED").length,
    totalCategoryPlacementsPublished: categoryReport.reduce((s, c) => s + c.published, 0),
    liveVerifiedPublished: entries.filter(
      (e) => e.publicationDecision === "PUBLISHED" && e.operationalStatus === "LIVE_VERIFIED",
    ).length,
    manualVerificationPublished: entries.filter(
      (e) => e.publicationDecision === "PUBLISHED" && e.operationalStatus === "MANUAL_VERIFICATION_REQUIRED",
    ).length,
    uncheckedPublished: entries.filter(
      (e) => e.publicationDecision === "PUBLISHED" && e.operationalStatus === "UNCHECKED",
    ).length,
    sfwVerifiedOnly: entries.filter(
      (e) => e.publicationDecision === "PUBLISHED" && e.sfwStatus === "SFW_VERIFIED",
    ).length,
    sfwMixedDefaultFilter: entries.filter(
      (e) => e.publicationDecision === "PUBLISHED" && e.sfwStatus === "MIXED_WITH_DEFAULT_SFW_FILTER",
    ).length,
    pendingReviewCount: pending.length,
    rejectedCount: rejected.length,
    duplicatesPrevented: duplicatePreventedCount,
    categoriesAt100: categoryReport.filter((c) => c.reached100).length,
    categoriesBelow100: categoryReport.filter((c) => !c.reached100).length,
  };

  const report = {
    generatedAt: new Date().toISOString(),
    targetPerCategory: TARGET_PER_CATEGORY,
    totals,
    categories: categoryReport,
    errors,
    warnings,
  };

  const outPath = path.join(ROOT, "data/catalog/manifests/coverage-report.json");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2), "utf8");

  console.log("[catalog:validate] Totals:", JSON.stringify(totals, null, 2));
  if (warnings.length > 0) {
    console.log(`[catalog:validate] Warnings (${warnings.length}):`, warnings.slice(0, 10));
  }
  if (errors.length > 0) {
    console.error(`[catalog:validate] FAILED with ${errors.length} error(s):`);
    for (const err of errors.slice(0, 30)) console.error("  -", err);
    process.exit(1);
  }
  console.log("[catalog:validate] PASSED — coverage report written to data/catalog/manifests/coverage-report.json");
}

main();
