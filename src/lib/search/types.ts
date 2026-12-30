import type { ContentType } from "@/db/schema/enums";
import type { DirectoryCategory, DirectoryListing, DiscoveryRealm } from "@/types/directory";

export type SearchSortKey =
  | "relevance"
  | "alpha_asc"
  | "alpha_desc"
  | "created_desc"
  | "updated_desc"
  | "date_desc";

export type SearchSourceState = "database" | "preview" | "error";

export interface SearchParamsState {
  q: string;
  type?: ContentType;
  category?: string;
  genre?: string;
  tag?: string;
  platform?: string;
  serviceType?: string;
  language?: string;
  region?: string;
  pricing?: string;
  registration?: string;
  playMode?: string;
  dateFrom?: string;
  dateTo?: string;
  sort: SearchSortKey;
  page: number;
  pageSize: number;
}

export interface SearchFacetOption {
  value: string;
  label: string;
  count: number;
}

export interface SearchFacets {
  contentTypes: SearchFacetOption[];
  categories: SearchFacetOption[];
  genres: SearchFacetOption[];
  tags: SearchFacetOption[];
  platforms: SearchFacetOption[];
  serviceTypes?: SearchFacetOption[];
  languages?: SearchFacetOption[];
  regions?: SearchFacetOption[];
  pricingModels: SearchFacetOption[];
  registrationOptions: SearchFacetOption[];
  playModes: SearchFacetOption[];
}

export interface SearchResultPayload {
  source: SearchSourceState;
  reason?: "not_configured" | "unavailable";
  error?: string;
  items: DirectoryListing[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  facets: SearchFacets;
  applied: SearchParamsState;
}

export interface SearchSuggestionItem {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  realm: DiscoveryRealm;
  href: string;
}

export interface SearchSuggestionCategory {
  id: string;
  slug: string;
  title: string;
  href: string;
}

export interface SearchSuggestionsPayload {
  source: SearchSourceState;
  error?: string;
  items: SearchSuggestionItem[];
  categories: SearchSuggestionCategory[];
  catalogCategories?: readonly DirectoryCategory[];
}
