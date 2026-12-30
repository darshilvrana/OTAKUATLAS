import type {
  RightsStatus,
  SfwStatus,
  TaxonomyCategorySlug,
} from "../../../src/lib/catalog/schema";
import type { PillarAccent } from "../../../src/lib/data/home";
import type {
  DiscoveryRealm,
  PlatformAvailability,
  PlayMode,
  PricingModel,
  RegistrationRequirement,
} from "../../../src/types/directory";

export interface SeedSiteDef {
  slug: string;
  name: string;
  url: string;
  /** Optional alternate URL key to look up in verification-results.json when canonical URL updated after redirect. */
  verifyLookupUrl?: string;
  altTitles?: string[];
  realm: DiscoveryRealm;
  contentType: "ANIME" | "MANGA" | "NOVEL" | "GAME";
  primaryCategory: TaxonomyCategorySlug;
  categories: TaxonomyCategorySlug[];
  subcategory: string;
  serviceType: string;
  rights: RightsStatus;
  sfw?: SfwStatus;
  accent?: PillarAccent;
  platforms: PlatformAvailability[];
  languages: string[];
  regions: string[];
  pricing: PricingModel;
  pricingNote?: string;
  reg: RegistrationRequirement;
  playMode?: PlayMode;
  genre?: string;
  tags: string[];
  features: string[];
  limitations?: string[];
  desc: string;
  full?: string;
  evidence?: string[];
}
