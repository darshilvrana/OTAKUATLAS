/**
 * Frontend directory data contracts prepared for future PostgreSQL + Drizzle ORM
 * integration (Phase 6+). No database tables or migrations exist in Phase 3.
 */

import type { PillarAccent } from "@/lib/data/home";
import type {
  OperationalStatus,
  RightsStatus,
  SfwStatus,
} from "@/lib/catalog/schema";

export type DiscoveryRealm = "anime" | "manga" | "novels" | "games" | "community" | "tools";

export type PlatformAvailability =
  | "Web"
  | "Android"
  | "iOS"
  | "PC"
  | "Browser"
  | "Console"
  | "E-Reader";

export type PricingModel =
  | "Free"
  | "Paid"
  | "Free-to-play"
  | "Freemium"
  | "Subscription"
  | "Mixed";

export type RegistrationRequirement =
  | "Optional"
  | "Required"
  | "Not required";

export type VerificationStatus =
  | "illustrative"
  | "pending"
  | "verified"
  | "needs_review";

export type PlayMode = "Single-player" | "Multiplayer" | "Both";

/**
 * Core directory listing contract matching future relational schema fields.
 * In Phase 3, preview records use `verificationStatus: "illustrative"`,
 * `officialUrl: null`, and null timestamps so no live claims or dates are faked.
 */
export interface DirectoryListing {
  id: string;
  slug: string;
  name: string;
  alternativeTitles?: readonly string[];
  description: string;
  fullDescription?: string;
  officialUrl: string | null;
  normalizedDomain?: string;
  realm: DiscoveryRealm;
  category: string;
  /** All canonical taxonomy category slugs this destination belongs to (deduplicated single record). */
  categories?: readonly string[];
  subcategory: string;
  serviceType?: string;
  logo: string | null;
  coverImage: string | null;
  monogram: string;
  accent: PillarAccent;
  supportedPlatforms: readonly PlatformAvailability[];
  supportedLanguages: readonly string[];
  supportedRegions?: readonly string[];
  pricingModel: PricingModel;
  pricingNote?: string | null;
  registrationRequired: RegistrationRequirement;
  playMode?: PlayMode;
  genre?: string;
  tags?: readonly string[];
  features: readonly string[];
  limitations: readonly string[];
  verificationStatus: VerificationStatus;
  rightsStatus?: RightsStatus;
  sfwStatus?: SfwStatus;
  operationalStatus?: OperationalStatus;
  evidenceUrls?: readonly string[];
  verificationNote?: string | null;
  isRealDirectory?: boolean;
  lastCheckedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export type CategoryGroup = "Watch & Read" | "Play" | "Community & Tools";

export interface DirectoryCategory {
  id: string;
  slug: string;
  title: string;
  description: string;
  group: CategoryGroup;
  href: string;
  accent: PillarAccent;
  iconKey:
    | "tv"
    | "compass"
    | "bookOpen"
    | "bookMarked"
    | "scrollText"
    | "library"
    | "feather"
    | "book"
    | "monitor"
    | "smartphone"
    | "globe"
    | "swords"
    | "sparkles"
    | "users"
    | "gamepad2"
    | "layers"
    | "messageSquare"
    | "palette"
    | "calendarCheck"
    | "wrench";
}

export interface DirectoryCollection {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  realm: DiscoveryRealm;
  coverImage: string;
  coverAlt: string;
  accent: PillarAccent;
  focusTags: readonly string[];
  entryCount: number | null;
  statusLabel: string;
  targetHref: string;
}

export type DirectorySortKey = "featured" | "name-asc" | "name-desc";

export interface DirectoryFilterState {
  query: string;
  subcategory: string;
  platform: string;
  language: string;
  pricing: string;
  registration: string;
  playMode: string;
  genre: string;
  sort: DirectorySortKey;
}
