import type { ContentType } from "@/db/schema/enums";
import type { PillarAccent } from "@/lib/data/home";
import type { DiscoveryRealm } from "@/types/directory";

export interface RecommendationCandidate {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  contentType: ContentType;
  realm: DiscoveryRealm;
  subcategory: string;
  monogram: string;
  accent: PillarAccent;
  status: "PUBLISHED";
  categoryIds: readonly string[];
  categoryNames: readonly string[];
  genreIds: readonly string[];
  genreNames: readonly string[];
  tagIds: readonly string[];
  tagNames: readonly string[];
  platformIds: readonly string[];
  platformNames: readonly string[];
  isEditorialFeatured: boolean;
  isEditorialSpotlight: boolean;
  bookmarkCount: number; // Real COUNT(user_bookmarks) — never fabricated
  publishedAt: Date | null;
  createdAt: Date | null;
}

export interface ExplicitRelationEdge {
  sourceItemId: string;
  targetItemId: string;
  relationType: string;
  note: string | null;
  isEditorial: boolean;
}

export interface UserPreferenceProfile {
  personalizationEnabled: boolean;
  preferredContentTypes: readonly ContentType[];
  preferredCategoryIds: readonly string[];
  preferredGenreIds: readonly string[];
  preferredTagIds: readonly string[];
  preferredPlatformIds: readonly string[];
  bookmarkedItemIds: readonly string[];
}

export type ExplanationKind =
  | "editorial_relation"
  | "preferred_genre"
  | "preferred_category"
  | "preferred_tag"
  | "preferred_platform"
  | "preferred_type"
  | "bookmark_affinity"
  | "similar_genre"
  | "similar_category"
  | "similar_tag"
  | "cross_medium"
  | "editorial_featured"
  | "recent_addition"
  | "most_bookmarked"
  | "explore_different";

export interface RecommendationExplanation {
  kind: ExplanationKind;
  label: string;
}

export interface RecommendationReasonBreakdown {
  editorialRelation: number;
  genres: number;
  categories: number;
  tags: number;
  platforms: number;
  contentType: number;
  bookmarks: number;
  editorialFeatured: number;
  freshness: number;
  crossMedium: number;
}

export interface ScoredRecommendation {
  item: RecommendationCandidate;
  score: number;
  breakdown: RecommendationReasonBreakdown;
  explanations: RecommendationExplanation[];
  primaryReason: string;
}

export type RecommendationRankingBasis =
  | "personalized_deterministic"
  | "similarity_deterministic"
  | "editorial_curated"
  | "recently_added"
  | "most_bookmarked"
  | "explore_different";

export interface RecommendationSectionData {
  id: string;
  title: string;
  description: string;
  basis: RecommendationRankingBasis;
  isPersonalized: boolean;
  anchorTitle?: string;
  items: ScoredRecommendation[];
}

export interface HomeRecommendationsBundle {
  source: "database" | "preview" | "error";
  error?: string;
  isPersonalized: boolean;
  sections: RecommendationSectionData[];
}
