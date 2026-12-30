import { z } from "zod";

export const EXACT_22_CATEGORY_SLUGS = [
  "anime-streaming-platforms",
  "anime-discovery-tools",
  "manga-platforms",
  "manhwa-platforms",
  "manhua-platforms",
  "web-novel-platforms",
  "light-novel-platforms",
  "digital-books",
  "pc-games",
  "mobile-games",
  "browser-games",
  "anime-rpgs",
  "gacha-games",
  "mmorpgs",
  "visual-novels",
  "indie-games",
  "anime-communities",
  "manga-communities",
  "gaming-communities",
  "art-illustration",
  "entertainment-trackers",
  "discovery-tools",
] as const;

export type TaxonomyCategorySlug = (typeof EXACT_22_CATEGORY_SLUGS)[number];

export const RIGHTS_STATUS_VALUES = [
  "OFFICIAL_PUBLISHER",
  "LICENSED_DISTRIBUTOR",
  "OFFICIAL_STUDIO_OR_DEVELOPER",
  "INDEPENDENT_CREATOR_PLATFORM",
  "COMMUNITY_PLATFORM",
  "REFERENCE_DATABASE",
  "THIRD_PARTY_RIGHTS_UNVERIFIED",
] as const;

export type RightsStatus = (typeof RIGHTS_STATUS_VALUES)[number];

export const SFW_STATUS_VALUES = [
  "SFW_VERIFIED",
  "MIXED_WITH_DEFAULT_SFW_FILTER",
  "NEEDS_SFW_REVIEW",
  "REJECTED_NSFW",
] as const;

export type SfwStatus = (typeof SFW_STATUS_VALUES)[number];

export const OPERATIONAL_STATUS_VALUES = [
  "LIVE_VERIFIED",
  "MANUAL_VERIFICATION_REQUIRED",
  "DEAD_OR_PARKED",
  "UNCHECKED",
] as const;

export type OperationalStatus = (typeof OPERATIONAL_STATUS_VALUES)[number];

export const PUBLICATION_DECISION_VALUES = [
  "PUBLISHED",
  "PENDING_REVIEW",
  "REJECTED",
] as const;

export type PublicationDecision = (typeof PUBLICATION_DECISION_VALUES)[number];

const safeHttpUrl = z
  .string()
  .trim()
  .url()
  .refine(
    (v) => {
      try {
        const u = new URL(v);
        return (u.protocol === "https:" || u.protocol === "http:") && !u.username && !u.password;
      } catch {
        return false;
      }
    },
    { message: "URL must be http(s) without embedded credentials." },
  );

/**
 * Normalizes a URL's hostname for strict duplicate detection:
 * strips protocol, leading `www.`, trailing slash, query, hash, and lowercases.
 */
export function normalizeCanonicalDomain(rawUrl: string): string {
  const parsed = new URL(rawUrl);
  return parsed.hostname.toLowerCase().replace(/^www\./, "");
}

/**
 * Produces a canonical comparison key for deduplication.
 * Preserves meaningful subpaths only when hosted on a shared platform root
 * (e.g., `store.steampowered.com/app/...` or `reddit.com/r/...`).
 */
export function normalizeCanonicalUrlKey(rawUrl: string): string {
  const parsed = new URL(rawUrl);
  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  let pathname = parsed.pathname.toLowerCase().replace(/\/+$/, "");
  // Strip trivial locale root prefixes so /en and /ja of the same site dedupe
  pathname = pathname.replace(/^\/(en|en-us|en-gb|jp|ja|kr|ko|zh|zh-cn|zh-tw|es|fr|de)$/, "");
  return `${host}${pathname}`;
}

export const catalogEntrySchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.string().trim().min(2).max(160),
  alternativeTitles: z.array(z.string().trim().min(1).max(120)).max(12).default([]),
  officialUrl: safeHttpUrl,
  normalizedDomain: z.string().trim().min(3).max(180),
  shortDescription: z.string().trim().min(20).max(280),
  description: z.string().trim().min(30).max(1500),
  realm: z.enum(["anime", "manga", "novels", "games", "community", "tools"]),
  contentType: z.enum(["ANIME", "MANGA", "NOVEL", "GAME"]),
  primaryCategory: z.enum(EXACT_22_CATEGORY_SLUGS),
  categorySlugs: z.array(z.enum(EXACT_22_CATEGORY_SLUGS)).min(1).max(10),
  subcategory: z.string().trim().min(2).max(80),
  serviceType: z.string().trim().min(3).max(80),
  monogram: z.string().trim().min(1).max(4),
  accent: z.enum(["indigo", "violet", "cyan", "mint", "gold"]),
  supportedPlatforms: z
    .array(z.enum(["Web", "Android", "iOS", "PC", "Browser", "Console", "E-Reader"]))
    .min(1),
  supportedLanguages: z.array(z.string().trim().min(2).max(40)).min(1),
  supportedRegions: z.array(z.string().trim().min(2).max(60)).min(1),
  pricingModel: z.enum(["Free", "Paid", "Free-to-play", "Freemium", "Subscription", "Mixed"]),
  pricingNote: z.string().trim().max(240).nullable().default(null),
  registrationRequired: z.enum(["Optional", "Required", "Not required"]),
  playMode: z.enum(["Single-player", "Multiplayer", "Both"]).nullable().optional(),
  genre: z.string().trim().min(2).max(60).nullable().optional(),
  tags: z.array(z.string().trim().min(2).max(50)).max(12).default([]),
  features: z.array(z.string().trim().min(2).max(80)).min(1).max(8),
  limitations: z.array(z.string().trim().min(2).max(180)).max(8).default([]),
  rightsStatus: z.enum(RIGHTS_STATUS_VALUES),
  sfwStatus: z.enum(SFW_STATUS_VALUES),
  operationalStatus: z.enum(OPERATIONAL_STATUS_VALUES),
  evidenceUrls: z.array(safeHttpUrl).min(1).max(6),
  lastVerifiedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  publicationDecision: z.enum(PUBLICATION_DECISION_VALUES),
  verificationNote: z.string().trim().max(400).nullable().optional(),
});

export type CatalogSourceEntry = z.infer<typeof catalogEntrySchema>;

export const rejectedCandidateSchema = z.object({
  name: z.string().trim().min(2).max(160),
  url: z.string().trim().min(4).max(500),
  domain: z.string().trim().min(3).max(180),
  attemptedCategories: z.array(z.enum(EXACT_22_CATEGORY_SLUGS)).min(1),
  reason: z.string().trim().min(10).max(500),
  rejectionCode: z.enum([
    "NSFW_PRIMARY",
    "PIRACY_OR_UNAUTHORIZED",
    "DEAD_OR_PARKED",
    "DUPLICATE_DOMAIN",
    "OFF_SCOPE",
    "SECURITY_OR_SCAM_RISK",
  ]),
  checkedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  evidenceUrl: z.string().trim().max(500).nullable().optional(),
});

export type RejectedCandidate = z.infer<typeof rejectedCandidateSchema>;

export const pendingReviewEntrySchema = z.object({
  name: z.string().trim().min(2).max(160),
  url: safeHttpUrl,
  normalizedDomain: z.string().trim().min(3).max(180),
  candidateCategories: z.array(z.enum(EXACT_22_CATEGORY_SLUGS)).min(1),
  serviceType: z.string().trim().min(3).max(80),
  rightsStatus: z.enum(RIGHTS_STATUS_VALUES),
  sfwStatus: z.enum(SFW_STATUS_VALUES),
  operationalStatus: z.enum(OPERATIONAL_STATUS_VALUES),
  reasonForReview: z.string().trim().min(10).max(800),
  userRequested: z.boolean().default(false),
  dmcaOrTermsNotes: z.string().trim().max(600).nullable().optional(),
  evidenceUrls: z.array(safeHttpUrl).min(1),
  checkedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  publicationDecision: z.literal("PENDING_REVIEW"),
});

export type PendingReviewEntry = z.infer<typeof pendingReviewEntrySchema>;
