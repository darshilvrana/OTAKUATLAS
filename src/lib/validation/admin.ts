import { z } from "zod";
import { validateSafeImageUrl } from "@/lib/storage/media-storage";
import {
  catalogStatusSchema,
  collectionStatusSchema,
  contentTypeSchema,
  editorialSectionSchema,
  optionalSafeUrlSchema,
  playModeSchema,
  pricingModelSchema,
  registrationSchema,
  slugSchema,
  verificationStatusSchema,
} from "@/db/validation";

const safeImageUrlField = z
  .string()
  .trim()
  .max(512)
  .nullable()
  .optional()
  .transform((val, ctx) => {
    const result = validateSafeImageUrl(val);
    if (!result.ok) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: result.error });
      return z.NEVER;
    }
    return result.value;
  });

const optionalDateField = z
  .string()
  .trim()
  .nullable()
  .optional()
  .transform((val, ctx) => {
    if (!val) return null;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Use YYYY-MM-DD format.",
      });
      return z.NEVER;
    }
    return val;
  });

const optionalDatetimeField = z
  .string()
  .trim()
  .nullable()
  .optional()
  .transform((val, ctx) => {
    if (!val) return null;
    const parsed = new Date(val);
    if (Number.isNaN(parsed.getTime())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Enter a valid date/time.",
      });
      return z.NEVER;
    }
    return parsed;
  });

const accentSchema = z.enum(["indigo", "violet", "cyan", "mint", "gold"]);
const platformTypeSchema = z.enum([
  "WEB",
  "MOBILE",
  "DESKTOP",
  "CONSOLE",
  "BROWSER",
  "E_READER",
]);

/**
 * Generates a normalized lowercase kebab-case slug without inventing randomness.
 */
export function toSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 140);
}

/**
 * Splits comma- or newline-delimited admin text input into clean unique items.
 */
export function parseDelimitedList(raw: string, maxItems = 20): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of raw.split(/[\n,]/)) {
    const cleaned = part.trim();
    if (!cleaned || seen.has(cleaned.toLowerCase())) continue;
    seen.add(cleaned.toLowerCase());
    result.push(cleaned);
    if (result.length >= maxItems) break;
  }
  return result;
}

// ---------------------------------------------------------------------------
// Catalog filters & mutations (all `.strict()` to prevent mass assignment)
// ---------------------------------------------------------------------------

export const adminCatalogFilterSchema = z.object({
  query: z.string().trim().max(120).default(""),
  contentType: contentTypeSchema.optional(),
  status: catalogStatusSchema.optional(),
  categoryId: z.string().uuid().optional(),
  publishedState: z
    .enum(["all", "published", "unpublished", "archived"])
    .default("all"),
  dateFrom: optionalDateField,
  dateTo: optionalDateField,
  sort: z
    .enum(["updated_desc", "created_desc", "title_asc", "published_desc"])
    .default("updated_desc"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export const adminCatalogCreateSchema = z
  .object({
    title: z.string().trim().min(2, "Title must be at least 2 characters.").max(200),
    slug: slugSchema,
    alternativeTitles: z.array(z.string().trim().min(1).max(200)).max(20).default([]),
    shortDescription: z
      .string()
      .trim()
      .min(10, "Short description must be at least 10 characters.")
      .max(320),
    description: z
      .string()
      .trim()
      .min(10, "Full description must be at least 10 characters.")
      .max(4000),
    contentType: contentTypeSchema,
    status: catalogStatusSchema.default("DRAFT"),
    pricingModel: pricingModelSchema.default("FREE"),
    registrationRequired: registrationSchema.default("OPTIONAL"),
    playMode: playModeSchema.nullable().optional(),
    verificationStatus: verificationStatusSchema.default("PENDING"),
    monogram: z.string().trim().min(1).max(4).default("OA"),
    accent: accentSchema.default("cyan"),
    subcategory: z.string().trim().min(2).max(80),
    supportedLanguages: z.array(z.string().trim().min(2).max(40)).max(30).default([]),
    features: z.array(z.string().trim().min(2).max(80)).max(20).default([]),
    limitations: z.array(z.string().trim().min(2).max(160)).max(20).default([]),
    coverImageUrl: safeImageUrlField,
    bannerImageUrl: safeImageUrlField,
    primaryExternalUrl: optionalSafeUrlSchema,
    officialWebsiteUrl: optionalSafeUrlSchema,
    releaseDate: optionalDateField,
    publicationDate: optionalDateField,
    categoryIds: z.array(z.string().uuid()).max(12).default([]),
    tagIds: z.array(z.string().uuid()).max(24).default([]),
    genreIds: z.array(z.string().uuid()).max(12).default([]),
    platformIds: z.array(z.string().uuid()).max(12).default([]),
  })
  .strict();

export const adminCatalogUpdateSchema = adminCatalogCreateSchema
  .extend({ id: z.string().uuid() })
  .strict();

export const adminCatalogTransitionSchema = z
  .object({
    id: z.string().uuid(),
    transition: z.enum(["publish", "unpublish", "archive", "restore"]),
  })
  .strict();

export const adminCatalogDeleteSchema = z
  .object({
    id: z.string().uuid(),
    confirmSlug: slugSchema,
  })
  .strict();

export const adminBulkStatusSchema = z
  .object({
    ids: z.array(z.string().uuid()).min(1).max(100),
    status: catalogStatusSchema,
  })
  .strict();

export const adminBulkCategorySchema = z
  .object({
    ids: z.array(z.string().uuid()).min(1).max(100),
    categoryId: z.string().uuid(),
    mode: z.enum(["add", "replace"]).default("add"),
  })
  .strict();

// ---------------------------------------------------------------------------
// Taxonomy schemas
// ---------------------------------------------------------------------------

export const adminCategoryUpsertSchema = z
  .object({
    id: z.string().uuid().optional(),
    name: z.string().trim().min(2).max(120),
    slug: slugSchema,
    description: z.string().trim().min(4).max(600),
    icon: z.string().trim().min(1).max(48).default("compass"),
    groupName: z.string().trim().min(2).max(64),
    accent: accentSchema.default("cyan"),
    href: z
      .string()
      .trim()
      .min(1)
      .max(255)
      .refine((v) => v.startsWith("/") && !v.startsWith("//"), {
        message: "Internal href must start with a single '/'.",
      }),
    parentId: z.string().uuid().nullable().optional(),
    displayOrder: z.coerce.number().int().min(0).default(0),
    isActive: z.boolean().default(true),
  })
  .strict();

export const adminTagUpsertSchema = z
  .object({
    id: z.string().uuid().optional(),
    name: z.string().trim().min(2).max(80),
    slug: slugSchema,
    description: z.string().trim().max(400).nullable().optional(),
  })
  .strict();

export const adminGenreUpsertSchema = adminTagUpsertSchema;

export const adminPlatformUpsertSchema = z
  .object({
    id: z.string().uuid().optional(),
    name: z.string().trim().min(2).max(80),
    slug: slugSchema,
    platformType: platformTypeSchema,
    description: z.string().trim().max(400).nullable().optional(),
  })
  .strict();

// ---------------------------------------------------------------------------
// Collections & Editorial schemas
// ---------------------------------------------------------------------------

export const adminCollectionUpsertSchema = z
  .object({
    id: z.string().uuid().optional(),
    title: z.string().trim().min(2).max(200),
    slug: slugSchema,
    description: z.string().trim().min(10).max(1000),
    categoryLabel: z.string().trim().min(2).max(80),
    realm: z.string().trim().min(2).max(32).default("anime"),
    coverImageUrl: safeImageUrlField,
    coverAlt: z.string().trim().max(280).nullable().optional(),
    accent: accentSchema.default("cyan"),
    focusTags: z.array(z.string().trim().min(1).max(40)).max(10).default([]),
    targetHref: z
      .string()
      .trim()
      .min(1)
      .max(255)
      .refine((v) => v.startsWith("/") && !v.startsWith("//"), {
        message: "Internal href must start with a single '/'.",
      }),
    status: collectionStatusSchema.default("DRAFT"),
    displayOrder: z.coerce.number().int().min(0).default(0),
  })
  .strict();

export const adminCollectionItemMutationSchema = z
  .object({
    collectionId: z.string().uuid(),
    catalogItemId: z.string().uuid(),
  })
  .strict();

export const adminCollectionReorderSchema = z
  .object({
    collectionId: z.string().uuid(),
    orderedItemIds: z.array(z.string().uuid()).min(1).max(200),
  })
  .strict();

export const adminEditorialUpsertSchema = z
  .object({
    id: z.string().uuid().optional(),
    sectionKey: editorialSectionSchema,
    catalogItemId: z.string().uuid().nullable().optional(),
    collectionId: z.string().uuid().nullable().optional(),
    titleOverride: z.string().trim().max(200).nullable().optional(),
    summaryOverride: z.string().trim().max(400).nullable().optional(),
    isEditorialCuration: z.literal(true).default(true),
    displayOrder: z.coerce.number().int().min(0).default(0),
    isActive: z.boolean().default(true),
    startsAt: optionalDatetimeField,
    endsAt: optionalDatetimeField,
  })
  .strict()
  .refine((v) => Boolean(v.catalogItemId) !== Boolean(v.collectionId), {
    message: "Choose either one catalog item or one collection (not both).",
  })
  .refine(
    (v) => !v.startsAt || !v.endsAt || v.endsAt.getTime() > v.startsAt.getTime(),
    { message: "End time must be after start time." },
  );

export const adminEditorialReorderSchema = z
  .object({
    sectionKey: editorialSectionSchema,
    orderedPlacementIds: z.array(z.string().uuid()).min(1).max(100),
  })
  .strict();

export const adminAuditFilterSchema = z.object({
  entityType: z.string().trim().max(48).optional(),
  actionPrefix: z.string().trim().max(48).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(25),
});

export const adminEntityIdSchema = z.object({ id: z.string().uuid() }).strict();

// ---------------------------------------------------------------------------
// Category cycle detection (pure helper, safe for unit testing)
// ---------------------------------------------------------------------------

/**
 * Walks upward from `candidateParentId` using `parentMap` (`id -> parentId`).
 * Returns `true` if linking `categoryId.parentId = candidateParentId` would
 * create a self-loop, multi-hop cycle, or reference a missing parent.
 */
export function wouldCreateCategoryCycle(
  categoryId: string | undefined,
  candidateParentId: string | null | undefined,
  parentMap: ReadonlyMap<string, string | null>,
): boolean {
  if (!candidateParentId) return false;
  if (!parentMap.has(candidateParentId)) return true;
  if (categoryId && candidateParentId === categoryId) return true;

  const visited = new Set<string>();
  let current: string | null = candidateParentId;
  while (current) {
    if (visited.has(current)) return true;
    visited.add(current);
    if (categoryId && current === categoryId) return true;
    current = parentMap.get(current) ?? null;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Audit log secret redaction (pure helper, safe for unit testing)
// ---------------------------------------------------------------------------

const SENSITIVE_KEY_PATTERN =
  /password|secret|token|cookie|authorization|credential|api[-_]?key|hash|dsn/i;
const PG_URI_PATTERN = /postgres(?:ql)?:\/\/[^\s'"]+/gi;

export type SafeAuditMetadata = Record<
  string,
  string | number | boolean | null | string[]
>;

/**
 * Filters arbitrary metadata to safe non-secret scalar values before writing
 * append-only audit logs. Any key resembling credentials is dropped outright.
 */
export function sanitizeAuditMetadata(
  input: Record<string, unknown> | undefined,
): SafeAuditMetadata {
  if (!input) return {};
  const clean: SafeAuditMetadata = {};
  for (const [key, value] of Object.entries(input)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) continue;
    if (value === null || typeof value === "boolean" || typeof value === "number") {
      clean[key] = value;
    } else if (typeof value === "string") {
      clean[key] = value.replace(PG_URI_PATTERN, "postgresql://[REDACTED]").slice(0, 200);
    } else if (Array.isArray(value)) {
      clean[key] = value
        .filter((v): v is string => typeof v === "string")
        .map((v) => v.replace(PG_URI_PATTERN, "postgresql://[REDACTED]").slice(0, 80))
        .slice(0, 25);
    }
  }
  return clean;
}

export function sanitizeAuditSummary(summary: string): string {
  return summary
    .replace(PG_URI_PATTERN, "postgresql://[REDACTED]")
    .replace(/(password|token|secret)=[^\s&'"]+/gi, "$1=[REDACTED]")
    .trim()
    .slice(0, 400);
}
