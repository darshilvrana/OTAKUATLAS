import { z } from "zod";
import type { ContentType } from "@/db/schema/enums";
import type {
  DirectoryCategory,
  DirectoryListing,
  DiscoveryRealm,
} from "@/types/directory";
import type {
  SearchFacetOption,
  SearchFacets,
  SearchParamsState,
  SearchResultPayload,
  SearchSortKey,
  SearchSuggestionsPayload,
} from "./types";

export const MAX_SEARCH_QUERY_LENGTH = 100;
export const DEFAULT_SEARCH_PAGE_SIZE = 12;

export const SEARCH_SORT_OPTIONS: ReadonlyArray<{
  value: SearchSortKey;
  label: string;
}> = [
  { value: "relevance", label: "Relevance" },
  { value: "alpha_asc", label: "Alphabetical (A–Z)" },
  { value: "alpha_desc", label: "Alphabetical (Z–A)" },
  { value: "created_desc", label: "Recently Added" },
  { value: "updated_desc", label: "Recently Updated" },
  { value: "date_desc", label: "Release / Publication Date" },
];

const REALM_TO_CONTENT: Partial<Record<DiscoveryRealm, ContentType>> = {
  anime: "ANIME",
  manga: "MANGA",
  novels: "NOVEL",
  games: "GAME",
};

export const CONTENT_TO_REALM: Record<ContentType, DiscoveryRealm> = {
  ANIME: "anime",
  MANGA: "manga",
  NOVEL: "novels",
  GAME: "games",
};

const safeFilterToken = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(/^[a-zA-Z0-9 _-]+$/);

const isoDateParam = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/);

export const searchParamsSchema = z.object({
  q: z
    .string()
    .optional()
    .transform((v) => normalizeSearchQuery(v ?? "")),
  type: z.enum(["ANIME", "MANGA", "NOVEL", "GAME"]).optional(),
  category: safeFilterToken.optional(),
  genre: safeFilterToken.optional(),
  tag: safeFilterToken.optional(),
  platform: safeFilterToken.optional(),
  serviceType: safeFilterToken.optional(),
  language: safeFilterToken.optional(),
  region: safeFilterToken.optional(),
  pricing: safeFilterToken.optional(),
  registration: safeFilterToken.optional(),
  playMode: safeFilterToken.optional(),
  dateFrom: isoDateParam.optional(),
  dateTo: isoDateParam.optional(),
  sort: z
    .enum([
      "relevance",
      "alpha_asc",
      "alpha_desc",
      "created_desc",
      "updated_desc",
      "date_desc",
    ])
    .optional(),
  page: z.coerce.number().int().min(1).max(500).default(1),
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .max(48)
    .default(DEFAULT_SEARCH_PAGE_SIZE),
});

/**
 * Trims, collapses whitespace, removes control characters, and caps length.
 */
export function normalizeSearchQuery(raw: string): string {
  return raw
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_SEARCH_QUERY_LENGTH);
}

/**
 * Escapes PostgreSQL LIKE/ILIKE metacharacters (`\`, `%`, `_`).
 */
export function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, "\\$&");
}

/**
 * Converts a normalized query into safe prefix-matching `to_tsquery` syntax
 * (e.g. "one piece" -> "one:* & piece:*"). Returns null when no alphanumeric
 * tokens exist so SQL never fails on malformed tsquery punctuation.
 */
export function buildSafePrefixTsQuery(normalized: string): string | null {
  const tokens = normalized
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 1)
    .slice(0, 8);
  if (tokens.length === 0) return null;
  return tokens.map((t) => `${t}:*`).join(" & ");
}

/**
 * Safely parses raw Next.js `searchParams` or URLSearchParams objects.
 * Unknown/invalid filter values are gracefully dropped rather than throwing 500s.
 */
export function parseSearchParams(
  raw: Record<string, string | string[] | undefined>,
  overrides: Partial<SearchParamsState> = {},
): SearchParamsState {
  const first = (key: string): string | undefined => {
    const val = raw[key];
    const str = Array.isArray(val) ? val[0] : val;
    const trimmed = str?.trim();
    return trimmed ? trimmed : undefined;
  };

  const maybeUpper = (val: string | undefined) => val?.toUpperCase();
  const safeParseField = <T>(schema: z.ZodType<T>, val: unknown): T | undefined => {
    const res = schema.safeParse(val);
    return res.success ? res.data : undefined;
  };

  const q = normalizeSearchQuery(overrides.q ?? first("q") ?? "");
  const type =
    overrides.type ??
    safeParseField(
      z.enum(["ANIME", "MANGA", "NOVEL", "GAME"]),
      maybeUpper(first("type")),
    );
  const category =
    overrides.category ?? safeParseField(safeFilterToken, first("category"));
  const genre =
    overrides.genre ?? safeParseField(safeFilterToken, first("genre"));
  const tag = overrides.tag ?? safeParseField(safeFilterToken, first("tag"));
  const platform =
    overrides.platform ?? safeParseField(safeFilterToken, first("platform"));
  const serviceType =
    overrides.serviceType ?? safeParseField(safeFilterToken, first("serviceType"));
  const language =
    overrides.language ?? safeParseField(safeFilterToken, first("language"));
  const region =
    overrides.region ?? safeParseField(safeFilterToken, first("region"));
  const pricing =
    overrides.pricing ?? safeParseField(safeFilterToken, first("pricing"));
  const registration =
    overrides.registration ??
    safeParseField(safeFilterToken, first("registration"));
  const playMode =
    overrides.playMode ?? safeParseField(safeFilterToken, first("playMode"));
  const dateFrom =
    overrides.dateFrom ?? safeParseField(isoDateParam, first("dateFrom"));
  const dateTo =
    overrides.dateTo ?? safeParseField(isoDateParam, first("dateTo"));

  const parsedSort = safeParseField(
    z.enum([
      "relevance",
      "alpha_asc",
      "alpha_desc",
      "created_desc",
      "updated_desc",
      "date_desc",
    ]),
    first("sort"),
  );
  const sort: SearchSortKey =
    overrides.sort ?? parsedSort ?? (q ? "relevance" : "alpha_asc");

  const page =
    overrides.page ??
    safeParseField(z.coerce.number().int().min(1).max(500), first("page")) ??
    1;
  const pageSize =
    overrides.pageSize ??
    safeParseField(
      z.coerce.number().int().min(1).max(48),
      first("pageSize"),
    ) ??
    DEFAULT_SEARCH_PAGE_SIZE;

  return {
    q,
    ...(type ? { type } : {}),
    ...(category ? { category } : {}),
    ...(genre ? { genre } : {}),
    ...(tag ? { tag } : {}),
    ...(platform ? { platform } : {}),
    ...(serviceType ? { serviceType } : {}),
    ...(language ? { language } : {}),
    ...(region ? { region } : {}),
    ...(pricing ? { pricing } : {}),
    ...(registration ? { registration } : {}),
    ...(playMode ? { playMode } : {}),
    ...(dateFrom ? { dateFrom } : {}),
    ...(dateTo ? { dateTo } : {}),
    sort,
    page,
    pageSize,
  };
}

/**
 * Serializes `SearchParamsState` into clean, deterministic URL query parameters,
 * omitting default values and optional `lockedType` (e.g. on `/anime`).
 */
export function serializeSearchParams(
  state: SearchParamsState,
  options: { lockedType?: ContentType } = {},
): string {
  const sp = new URLSearchParams();
  if (state.q) sp.set("q", state.q);
  if (state.type && state.type !== options.lockedType) sp.set("type", state.type);
  if (state.category) sp.set("category", state.category);
  if (state.genre) sp.set("genre", state.genre);
  if (state.tag) sp.set("tag", state.tag);
  if (state.platform) sp.set("platform", state.platform);
  if (state.serviceType) sp.set("serviceType", state.serviceType);
  if (state.language) sp.set("language", state.language);
  if (state.region) sp.set("region", state.region);
  if (state.pricing) sp.set("pricing", state.pricing);
  if (state.registration) sp.set("registration", state.registration);
  if (state.playMode) sp.set("playMode", state.playMode);
  if (state.dateFrom) sp.set("dateFrom", state.dateFrom);
  if (state.dateTo) sp.set("dateTo", state.dateTo);

  const defaultSort: SearchSortKey = state.q ? "relevance" : "alpha_asc";
  if (state.sort && state.sort !== defaultSort) sp.set("sort", state.sort);
  if (state.page > 1) sp.set("page", String(state.page));

  return sp.toString();
}

export function slugifyFilterValue(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// ---------------------------------------------------------------------------
// Bounded typo tolerance & preview search parity (used when DB is unconfigured)
// ---------------------------------------------------------------------------

function boundedLevenshtein(a: string, b: string, maxDist = 2): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > maxDist) return maxDist + 1;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  const curr = new Array<number>(b.length + 1).fill(0);

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        (prev[j] ?? maxDist + 1) + 1,
        (curr[j - 1] ?? maxDist + 1) + 1,
        (prev[j - 1] ?? maxDist + 1) + cost,
      );
      if (curr[j]! < rowMin) rowMin = curr[j]!;
    }
    if (rowMin > maxDist) return maxDist + 1;
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j]!;
  }
  return prev[b.length] ?? maxDist + 1;
}

/**
 * Scores a listing against a normalized query with exact, prefix, substring,
 * and bounded typo tolerance (distance 1 for length 4–6, 2 for length >= 7).
 */
export function scoreListingMatch(
  item: DirectoryListing,
  normalizedQuery: string,
): number {
  if (!normalizedQuery) return 1;
  const q = normalizedQuery.toLowerCase();
  const title = item.name.toLowerCase();
  const slug = item.slug.toLowerCase();
  const alt = (item.alternativeTitles ?? []).join(" ").toLowerCase();
  const body =
    `${alt} ${item.normalizedDomain ?? ""} ${item.serviceType ?? ""} ${item.category} ${(item.categories ?? []).join(" ")} ${item.subcategory} ${item.description} ${(item.tags ?? []).join(" ")} ${item.features.join(" ")} ${item.supportedPlatforms.join(" ")} ${item.supportedLanguages.join(" ")} ${(item.supportedRegions ?? []).join(" ")} ${item.genre ?? ""}`.toLowerCase();

  if (title === q) return 100;
  if (title.startsWith(q)) return 80;
  if (title.includes(q)) return 65;
  if (alt && alt.includes(q)) return 60;
  if (slug.includes(q)) return 55;
  if (item.normalizedDomain && item.normalizedDomain.includes(q)) return 52;
  if (body.includes(q)) return 40;

  const queryTokens = q.split(/\s+/).filter(Boolean);
  const words = `${title} ${slug.replace(/-/g, " ")} ${body}`
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 2);

  let matched = 0;
  let score = 0;
  for (const token of queryTokens) {
    if (words.some((w) => w === token)) {
      matched++;
      score += 20;
    } else if (words.some((w) => w.startsWith(token))) {
      matched++;
      score += 14;
    } else if (token.length >= 4) {
      const allowed = token.length >= 7 ? 2 : 1;
      if (words.some((w) => boundedLevenshtein(token, w, allowed) <= allowed)) {
        matched++;
        score += 8;
      }
    }
  }

  return matched === queryTokens.length ? score : 0;
}

function buildFacetOptions(
  values: Map<string, { label: string; count: number }>,
): SearchFacetOption[] {
  return [...values.entries()]
    .filter(([, meta]) => meta.count > 0)
    .map(([value, meta]) => ({ value, label: meta.label, count: meta.count }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

function bump(
  map: Map<string, { label: string; count: number }>,
  value: string,
  label: string,
) {
  const existing = map.get(value);
  if (existing) existing.count++;
  else map.set(value, { label, count: 1 });
}

export function buildEmptyFacets(): SearchFacets {
  return {
    contentTypes: [],
    categories: [],
    genres: [],
    tags: [],
    platforms: [],
    serviceTypes: [],
    languages: [],
    regions: [],
    pricingModels: [],
    registrationOptions: [],
    playModes: [],
  };
}

/**
 * Fallback preview search operating exclusively when `DATABASE_URL` is absent.
 * Never fabricates dates or popularity metrics.
 */
export function searchPreviewListings(
  allListings: readonly DirectoryListing[],
  params: SearchParamsState,
): SearchResultPayload {
  // Compute available facet options from scope-matching items (type lock only)
  const scopedBase = params.type
    ? allListings.filter((i) => REALM_TO_CONTENT[i.realm] === params.type)
    : allListings;

  const contentTypes = new Map<string, { label: string; count: number }>();
  const categories = new Map<string, { label: string; count: number }>();
  const genres = new Map<string, { label: string; count: number }>();
  const tags = new Map<string, { label: string; count: number }>();
  const platforms = new Map<string, { label: string; count: number }>();
  const serviceTypes = new Map<string, { label: string; count: number }>();
  const languages = new Map<string, { label: string; count: number }>();
  const regions = new Map<string, { label: string; count: number }>();
  const pricingModels = new Map<string, { label: string; count: number }>();
  const registrationOptions = new Map<string, { label: string; count: number }>();
  const playModes = new Map<string, { label: string; count: number }>();

  const formatSlugLabel = (s: string) =>
    s
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ")
      .replace(/\bRpgs\b/, "RPGs")
      .replace(/\bMmorpgs\b/, "MMORPGs")
      .replace(/\bPc\b/, "PC");

  for (const item of allListings) {
    const ct = REALM_TO_CONTENT[item.realm];
    if (!ct) continue;
    bump(contentTypes, ct, item.realm.charAt(0).toUpperCase() + item.realm.slice(1));
  }
  for (const item of scopedBase) {
    const catSlugs =
      item.categories && item.categories.length > 0
        ? item.categories
        : [slugifyFilterValue(item.category)];
    for (const cSlug of new Set(catSlugs)) {
      const label =
        cSlug === slugifyFilterValue(item.category)
          ? item.category
          : formatSlugLabel(cSlug);
      bump(categories, cSlug, label);
    }
    if (item.genre) bump(genres, slugifyFilterValue(item.genre), item.genre);
    for (const t of new Set(item.tags ?? [])) {
      bump(tags, slugifyFilterValue(t), t);
    }
    for (const p of item.supportedPlatforms) {
      bump(platforms, slugifyFilterValue(p), p);
    }
    if (item.serviceType) {
      bump(serviceTypes, slugifyFilterValue(item.serviceType), item.serviceType);
    }
    for (const lang of new Set(item.supportedLanguages)) {
      bump(languages, slugifyFilterValue(lang), lang);
    }
    for (const reg of new Set(item.supportedRegions ?? [])) {
      bump(regions, slugifyFilterValue(reg), reg);
    }
    bump(pricingModels, slugifyFilterValue(item.pricingModel), item.pricingModel);
    bump(
      registrationOptions,
      slugifyFilterValue(item.registrationRequired),
      item.registrationRequired,
    );
    if (item.playMode) bump(playModes, slugifyFilterValue(item.playMode), item.playMode);
  }

  const scored: Array<{ item: DirectoryListing; score: number }> = [];
  for (const item of scopedBase) {
    if (params.category) {
      const wanted = slugifyFilterValue(params.category);
      const matchesPrimary = slugifyFilterValue(item.category) === wanted;
      const matchesSub = slugifyFilterValue(item.subcategory) === wanted;
      const matchesMulti = (item.categories ?? []).some(
        (c) => slugifyFilterValue(c) === wanted,
      );
      if (!matchesPrimary && !matchesSub && !matchesMulti) continue;
    }
    if (
      params.genre &&
      (!item.genre || slugifyFilterValue(item.genre) !== slugifyFilterValue(params.genre))
    ) {
      continue;
    }
    if (params.tag) {
      const wantedTag = slugifyFilterValue(params.tag);
      const hasTag =
        (item.tags ?? []).some((t) => slugifyFilterValue(t) === wantedTag) ||
        item.features.some((f) => slugifyFilterValue(f) === wantedTag);
      if (!hasTag) continue;
    }
    if (
      params.platform &&
      !item.supportedPlatforms.some(
        (p) => slugifyFilterValue(p) === slugifyFilterValue(params.platform!),
      )
    ) {
      continue;
    }
    if (
      params.serviceType &&
      (!item.serviceType ||
        slugifyFilterValue(item.serviceType) !== slugifyFilterValue(params.serviceType))
    ) {
      continue;
    }
    if (
      params.language &&
      !item.supportedLanguages.some(
        (l) => slugifyFilterValue(l) === slugifyFilterValue(params.language!),
      )
    ) {
      continue;
    }
    if (
      params.region &&
      !(item.supportedRegions ?? []).some(
        (r) => slugifyFilterValue(r) === slugifyFilterValue(params.region!),
      )
    ) {
      continue;
    }
    if (
      params.pricing &&
      slugifyFilterValue(item.pricingModel) !== slugifyFilterValue(params.pricing)
    ) {
      continue;
    }
    if (
      params.registration &&
      slugifyFilterValue(item.registrationRequired) !==
        slugifyFilterValue(params.registration)
    ) {
      continue;
    }
    if (
      params.playMode &&
      (!item.playMode ||
        slugifyFilterValue(item.playMode) !== slugifyFilterValue(params.playMode))
    ) {
      continue;
    }
    // Date filters cannot match preview items whose timestamps are honestly null.
    if (params.dateFrom || params.dateTo) continue;

    const score = scoreListingMatch(item, params.q);
    if (score > 0) scored.push({ item, score });
  }

  scored.sort((a, b) => {
    switch (params.sort) {
      case "alpha_desc":
        return b.item.name.localeCompare(a.item.name) || a.item.id.localeCompare(b.item.id);
      case "alpha_asc":
        return a.item.name.localeCompare(b.item.name) || a.item.id.localeCompare(b.item.id);
      case "created_desc":
      case "updated_desc":
      case "date_desc":
        // Preview items carry honest null dates; fall back deterministically to A–Z.
        return a.item.name.localeCompare(b.item.name) || a.item.id.localeCompare(b.item.id);
      case "relevance":
      default:
        return (
          b.score - a.score ||
          a.item.name.localeCompare(b.item.name) ||
          a.item.id.localeCompare(b.item.id)
        );
    }
  });

  const total = scored.length;
  const totalPages = Math.max(1, Math.ceil(total / params.pageSize));
  const safePage = Math.min(params.page, totalPages);
  const start = (safePage - 1) * params.pageSize;
  const items = scored.slice(start, start + params.pageSize).map((s) => s.item);

  return {
    source: "preview",
    reason: "not_configured",
    items,
    total,
    page: safePage,
    pageSize: params.pageSize,
    totalPages,
    facets: {
      contentTypes: buildFacetOptions(contentTypes),
      categories: buildFacetOptions(categories),
      genres: buildFacetOptions(genres),
      tags: buildFacetOptions(tags),
      platforms: buildFacetOptions(platforms),
      serviceTypes: buildFacetOptions(serviceTypes),
      languages: buildFacetOptions(languages),
      regions: buildFacetOptions(regions),
      pricingModels: buildFacetOptions(pricingModels),
      registrationOptions: buildFacetOptions(registrationOptions),
      playModes: buildFacetOptions(playModes),
    },
    applied: { ...params, page: safePage },
  };
}

export function suggestPreviewCatalog(
  allListings: readonly DirectoryListing[],
  allCategories: readonly DirectoryCategory[],
  rawQuery: string,
): SearchSuggestionsPayload {
  const q = normalizeSearchQuery(rawQuery);
  const items = allListings
    .map((item) => ({ item, score: scoreListingMatch(item, q) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name))
    .slice(0, 6)
    .map(({ item }) => ({
      id: item.id,
      slug: item.slug,
      title: item.name,
      subtitle: `${item.category} · ${item.pricingModel}`,
      realm: item.realm,
      href: item.isRealDirectory
        ? `/item/${item.slug}`
        : `/${item.realm}?q=${encodeURIComponent(item.name)}`,
    }));

  const cats = allCategories
    .filter((c) => {
      if (!q) return true;
      const hay = `${c.title} ${c.description} ${c.group}`.toLowerCase();
      return hay.includes(q.toLowerCase());
    })
    .slice(0, 4)
    .map((c) => ({
      id: c.id,
      slug: c.slug,
      title: c.title,
      href: c.href,
    }));

  return {
    source: "preview",
    items,
    categories: cats,
  };
}
