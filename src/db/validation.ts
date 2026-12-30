import { z } from "zod";
import { parseSafeExternalUrl } from "@/lib/security/url";

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const slugSchema = z
  .string()
  .trim()
  .min(2, "Slug must be at least 2 characters.")
  .max(160, "Slug must be under 160 characters.")
  .regex(SLUG_REGEX, "Slug must use lowercase letters, numbers, and hyphens.");

export const optionalSafeUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .refine(
    (value) => {
      const parsed = parseSafeExternalUrl(value);
      return parsed !== null && (parsed.protocol === "https:" || parsed.protocol === "http:");
    },
    { message: "External URLs must use http(s) with no embedded credentials." },
  )
  .nullable()
  .optional();

export const contentTypeSchema = z.enum(["ANIME", "MANGA", "NOVEL", "GAME"]);
export const catalogStatusSchema = z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]);
export const pricingModelSchema = z.enum([
  "FREE",
  "PAID",
  "FREE_TO_PLAY",
  "FREEMIUM",
  "SUBSCRIPTION",
  "MIXED",
]);
export const registrationSchema = z.enum([
  "NOT_REQUIRED",
  "OPTIONAL",
  "REQUIRED",
]);
export const verificationStatusSchema = z.enum([
  "ILLUSTRATIVE",
  "PENDING",
  "VERIFIED",
  "NEEDS_REVIEW",
]);
export const playModeSchema = z.enum(["SINGLE_PLAYER", "MULTIPLAYER", "BOTH"]);
export const collectionStatusSchema = z.enum([
  "DRAFT",
  "PUBLISHED",
  "ARCHIVED",
]);
export const editorialSectionSchema = z.enum([
  "FEATURED_DISCOVERIES",
  "TRENDING_EDITORIAL",
  "NEW_DISCOVERIES",
  "CURATED_COLLECTIONS",
]);

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(24),
});

export const catalogFilterSchema = paginationSchema.extend({
  contentType: contentTypeSchema.optional(),
  categorySlug: slugSchema.optional(),
  platformSlug: slugSchema.optional(),
  genreSlug: slugSchema.optional(),
  tagSlug: slugSchema.optional(),
  pricingModel: pricingModelSchema.optional(),
  registrationRequired: registrationSchema.optional(),
  playMode: playModeSchema.optional(),
  query: z.string().trim().max(120).optional(),
  sort: z.enum(["featured", "title_asc", "title_desc", "published_desc"]).default("featured"),
});

export const catalogItemInputSchema = z.object({
  slug: slugSchema,
  title: z.string().trim().min(2).max(200),
  alternativeTitles: z.array(z.string().trim().min(1).max(200)).max(20).default([]),
  shortDescription: z.string().trim().min(10).max(320),
  description: z.string().trim().min(10).max(4000),
  contentType: contentTypeSchema,
  status: catalogStatusSchema.default("DRAFT"),
  pricingModel: pricingModelSchema.default("FREE"),
  registrationRequired: registrationSchema.default("OPTIONAL"),
  playMode: playModeSchema.nullable().optional(),
  verificationStatus: verificationStatusSchema.default("ILLUSTRATIVE"),
  monogram: z.string().trim().min(1).max(4).default("OA"),
  accent: z.enum(["indigo", "violet", "cyan", "mint", "gold"]).default("cyan"),
  subcategory: z.string().trim().min(2).max(80),
  supportedLanguages: z.array(z.string().trim().min(2).max(40)).max(30).default([]),
  features: z.array(z.string().trim().min(2).max(80)).max(20).default([]),
  limitations: z.array(z.string().trim().min(2).max(160)).max(20).default([]),
  coverImageUrl: z.string().trim().max(512).nullable().optional(),
  bannerImageUrl: z.string().trim().max(512).nullable().optional(),
  primaryExternalUrl: optionalSafeUrlSchema,
  officialWebsiteUrl: optionalSafeUrlSchema,
  isFixture: z.boolean().default(false),
  releaseDate: z.string().date().nullable().optional(),
  publicationDate: z.string().date().nullable().optional(),
  categorySlugs: z.array(slugSchema).max(10).default([]),
  tagSlugs: z.array(slugSchema).max(20).default([]),
  genreSlugs: z.array(slugSchema).max(10).default([]),
  platformSlugs: z.array(slugSchema).max(12).default([]),
});

export const categoryInputSchema = z.object({
  slug: slugSchema,
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(4).max(600),
  icon: z.string().trim().min(1).max(48).default("compass"),
  groupName: z.string().trim().min(2).max(64),
  accent: z.enum(["indigo", "violet", "cyan", "mint", "gold"]).default("cyan"),
  href: z.string().trim().min(1).max(255).refine((v) => v.startsWith("/"), {
    message: "Internal category href must start with '/'.",
  }),
  displayOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
  parentId: z.string().uuid().nullable().optional(),
});

export const collectionInputSchema = z.object({
  slug: slugSchema,
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().min(10).max(1000),
  categoryLabel: z.string().trim().min(2).max(80),
  realm: z.string().trim().min(2).max(32).default("anime"),
  coverImageUrl: z.string().trim().max(512).nullable().optional(),
  coverAlt: z.string().trim().max(280).nullable().optional(),
  accent: z.enum(["indigo", "violet", "cyan", "mint", "gold"]).default("cyan"),
  focusTags: z.array(z.string().trim().min(1).max(40)).max(10).default([]),
  targetHref: z.string().trim().min(1).max(255).refine((v) => v.startsWith("/"), {
    message: "Internal target href must start with '/'.",
  }),
  status: collectionStatusSchema.default("DRAFT"),
  isFixture: z.boolean().default(false),
  displayOrder: z.number().int().min(0).default(0),
});

export const editorialPlacementInputSchema = z
  .object({
    sectionKey: editorialSectionSchema,
    catalogItemId: z.string().uuid().nullable().optional(),
    collectionId: z.string().uuid().nullable().optional(),
    titleOverride: z.string().trim().max(200).nullable().optional(),
    summaryOverride: z.string().trim().max(400).nullable().optional(),
    isEditorialCuration: z.boolean().default(true),
    displayOrder: z.number().int().min(0).default(0),
    isActive: z.boolean().default(true),
  })
  .refine(
    (v) => Boolean(v.catalogItemId) !== Boolean(v.collectionId),
    { message: "Placement must reference exactly one catalog item or collection." },
  );

export type CatalogFilterInput = z.infer<typeof catalogFilterSchema>;
export type CatalogItemInput = z.infer<typeof catalogItemInputSchema>;
export type CategoryInput = z.infer<typeof categoryInputSchema>;
export type CollectionInput = z.infer<typeof collectionInputSchema>;
export type EditorialPlacementInput = z.infer<
  typeof editorialPlacementInputSchema
>;
