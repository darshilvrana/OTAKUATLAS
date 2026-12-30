/**
 * Typed homepage data structures and strictly SFW illustrative preview content.
 *
 * IMPORTANT: No database exists in Phase 2. Entries in Featured Discoveries,
 * Trending Now, and Curated Collections are explicitly illustrative concepts
 * and do NOT claim real partnerships, endorsements, live popularity rankings,
 * or verified status.
 */

export type PillarAccent = "indigo" | "violet" | "cyan" | "mint" | "gold";

export interface QuickAdventureItem {
  id: "anime" | "manga" | "novels" | "games";
  title: string;
  eyebrow: string;
  description: string;
  href: string;
  imageSrc: string;
  imageAlt: string;
  accent: PillarAccent;
  highlights: readonly string[];
}

export interface FeaturedDiscoveryItem {
  id: string;
  name: string;
  category: string;
  description: string;
  platforms: readonly string[];
  accessModel: string;
  href: string;
  accent: PillarAccent;
  isIllustrative: true;
  monogram: string;
}

export interface TrendingEntry {
  id: string;
  slot: string;
  title: string;
  category: string;
  summary: string;
  signalLabel: string;
  href: string;
  accent: PillarAccent;
  isIllustrative: true;
}

export interface CategoryTile {
  id: string;
  title: string;
  description: string;
  href: string;
  iconKey:
    | "tv"
    | "bookOpen"
    | "library"
    | "monitor"
    | "smartphone"
    | "globe"
    | "swords"
    | "users"
    | "sparkles"
    | "messageSquare"
    | "palette"
    | "wrench";
  accent: PillarAccent;
  group: "Watch & Read" | "Play" | "Community & Tools";
}

export interface CollectionConcept {
  id: string;
  title: string;
  eyebrow: string;
  description: string;
  focusTags: readonly string[];
  href: string;
  accent: PillarAccent;
  isConcept: true;
}

export const HERO_MEDIA = {
  src: "/images/hero-atlas.jpg",
  alt: "Original cosmic anime-inspired illustration of a celestial portal and astral observatory suspended above indigo twilight clouds",
} as const;

export const PROMO_MEDIA = {
  src: "/images/promo-worlds.svg",
  alt: "Original panoramic anime-inspired illustration showing four floating islands linked by luminous indigo, violet, and cyan starlight bridges",
} as const;

export const QUICK_ADVENTURES: readonly QuickAdventureItem[] = [
  {
    id: "anime",
    title: "Anime",
    eyebrow: "Watch & Track",
    description:
      "Discover licensed streaming platforms, seasonal reference guides, and episode tracking hubs.",
    href: "/anime",
    imageSrc: "/images/discovery-anime.svg",
    imageAlt:
      "Original illustration of a floating sky citadel under cyan and violet aurora ribbons",
    accent: "cyan",
    highlights: ["Licensed Hubs", "Databases", "Trackers"],
  },
  {
    id: "manga",
    title: "Manga",
    eyebrow: "Read & Collect",
    description:
      "Explore official digital readers, publisher catalogs, and webtoon or manhwa storefronts.",
    href: "/manga",
    imageSrc: "/images/discovery-manga.svg",
    imageAlt:
      "Original stylized illustration of a crescent pavilion rising above misty indigo peaks",
    accent: "violet",
    highlights: ["Publishers", "Manhwa", "Readers"],
  },
  {
    id: "novels",
    title: "Novels",
    eyebrow: "Stories & Lore",
    description:
      "Find legitimate light novel imprints, translated web fiction platforms, and reading communities.",
    href: "/novels",
    imageSrc: "/images/discovery-novels.svg",
    imageAlt:
      "Original illustration of a starry celestial archive interior lit with golden dust and cyan astrolabe rings",
    accent: "gold",
    highlights: ["Light Novels", "Web Fiction", "Catalogs"],
  },
  {
    id: "games",
    title: "Games",
    eyebrow: "Play & Connect",
    description:
      "Navigate anime-inspired RPGs, MMORPG worlds, visual novels, mobile hits, and browser hubs.",
    href: "/games",
    imageSrc: "/images/discovery-games.svg",
    imageAlt:
      "Original sci-fi anime-inspired illustration of a floating crystal monolith island etched with glowing cyan pathways",
    accent: "indigo",
    highlights: ["RPGs", "MMORPGs", "Visual Novels"],
  },
] as const;

export const FEATURED_DISCOVERIES: readonly FeaturedDiscoveryItem[] = [
  {
    id: "slot-anime-hub",
    name: "Licensed Simulcast Directory",
    category: "Anime Platform",
    description:
      "Illustrative entry slot for comparing official regional streaming availability, subtitles, and catalog strengths.",
    platforms: ["Web", "Mobile", "Smart TV"],
    accessModel: "Catalog Slot",
    href: "/anime",
    accent: "cyan",
    isIllustrative: true,
    monogram: "AN",
  },
  {
    id: "slot-manga-reader",
    name: "Digital Manga & Manhwa Shelf",
    category: "Manga & Manhwa",
    description:
      "Illustrative entry slot for official chapter readers, publisher memberships, and cross-device reading sync.",
    platforms: ["Web", "iOS", "Android"],
    accessModel: "Catalog Slot",
    href: "/manga",
    accent: "violet",
    isIllustrative: true,
    monogram: "MG",
  },
  {
    id: "slot-novel-press",
    name: "Light Novel Archive Hub",
    category: "Web & Light Novels",
    description:
      "Illustrative entry slot for licensed volume releases, serialized fiction imprints, and glossary trackers.",
    platforms: ["Web", "E-Reader", "Mobile"],
    accessModel: "Catalog Slot",
    href: "/novels",
    accent: "gold",
    isIllustrative: true,
    monogram: "NV",
  },
  {
    id: "slot-rpg-portal",
    name: "Cross-Platform Anime RPG Hub",
    category: "Anime RPGs",
    description:
      "Illustrative entry slot for discovering story-driven action RPGs, official launchers, and community wikis.",
    platforms: ["PC", "Console", "Mobile"],
    accessModel: "Catalog Slot",
    href: "/games",
    accent: "indigo",
    isIllustrative: true,
    monogram: "GM",
  },
  {
    id: "slot-creator-art",
    name: "Illustration & Portfolio Stage",
    category: "Art & Illustration",
    description:
      "Illustrative entry slot for legitimate artist showcases, digital illustration communities, and reference tools.",
    platforms: ["Web", "Tablet"],
    accessModel: "Catalog Slot",
    href: "/explore#categories",
    accent: "mint",
    isIllustrative: true,
    monogram: "AR",
  },
  {
    id: "slot-tracking-tool",
    name: "Watchlist & Release Calendar",
    category: "Entertainment Tools",
    description:
      "Illustrative entry slot for planning seasonal schedules, tracking reading progress, and comparing platforms.",
    platforms: ["Web", "Mobile"],
    accessModel: "Catalog Slot",
    href: "/explore#categories",
    accent: "cyan",
    isIllustrative: true,
    monogram: "TL",
  },
] as const;

export const TRENDING_PREVIEW_ITEMS: readonly TrendingEntry[] = [
  {
    id: "trend-slot-1",
    slot: "01",
    title: "Seasonal Anime Discovery Guide",
    category: "Anime",
    summary:
      "Illustrative showcase slot reserved for real community-driven discovery momentum once live directory data connects.",
    signalLabel: "Preview Slot",
    href: "/trending",
    accent: "cyan",
    isIllustrative: true,
  },
  {
    id: "trend-slot-2",
    slot: "02",
    title: "Official Manhwa & Webtoon Spotlight",
    category: "Manga & Manhwa",
    summary:
      "Illustrative slot designed for highlighting rising legitimate reading destinations without fabricated traffic metrics.",
    signalLabel: "Preview Slot",
    href: "/trending",
    accent: "violet",
    isIllustrative: true,
  },
  {
    id: "trend-slot-3",
    slot: "03",
    title: "Co-op & Open-World Anime RPGs",
    category: "Games",
    summary:
      "Illustrative slot prepared for tracking newly featured multi-platform game hubs and community launches.",
    signalLabel: "Preview Slot",
    href: "/trending",
    accent: "indigo",
    isIllustrative: true,
  },
  {
    id: "trend-slot-4",
    slot: "04",
    title: "Serialized Light Novel Imprints",
    category: "Novels",
    summary:
      "Illustrative slot structured to surface emerging web fiction platforms and officially translated series.",
    signalLabel: "Preview Slot",
    href: "/trending",
    accent: "gold",
    isIllustrative: true,
  },
  {
    id: "trend-slot-5",
    slot: "05",
    title: "Companion Trackers & Discovery Tools",
    category: "Tools",
    summary:
      "Illustrative slot ready for legitimate release calendars, watchlist organizers, and platform comparison utilities.",
    signalLabel: "Preview Slot",
    href: "/trending",
    accent: "mint",
    isIllustrative: true,
  },
] as const;

export const GENERAL_CATEGORIES: readonly CategoryTile[] = [
  {
    id: "anime-streaming",
    title: "Anime Streaming Platforms",
    description: "Official simulcast services, catalogs, and regional guides.",
    href: "/anime",
    iconKey: "tv",
    accent: "cyan",
    group: "Watch & Read",
  },
  {
    id: "manga-manhwa",
    title: "Manga & Manhwa",
    description: "Licensed chapter readers, digital publishers, and webtoons.",
    href: "/manga",
    iconKey: "bookOpen",
    accent: "violet",
    group: "Watch & Read",
  },
  {
    id: "web-light-novels",
    title: "Web Novels & Light Novels",
    description: "Translated volumes, serialized fiction, and reading hubs.",
    href: "/novels",
    iconKey: "library",
    accent: "gold",
    group: "Watch & Read",
  },
  {
    id: "pc-games",
    title: "PC Games",
    description: "Official storefronts, launchers, and desktop-first worlds.",
    href: "/games",
    iconKey: "monitor",
    accent: "indigo",
    group: "Play",
  },
  {
    id: "mobile-games",
    title: "Mobile Games",
    description: "Anime-inspired adventures built for iOS and Android play.",
    href: "/games",
    iconKey: "smartphone",
    accent: "cyan",
    group: "Play",
  },
  {
    id: "browser-games",
    title: "Browser Games",
    description: "Instant-play web worlds requiring no heavy installation.",
    href: "/games",
    iconKey: "globe",
    accent: "mint",
    group: "Play",
  },
  {
    id: "anime-rpgs",
    title: "Anime RPGs",
    description: "Story-rich action, turn-based, and party-driven RPG hubs.",
    href: "/games",
    iconKey: "swords",
    accent: "violet",
    group: "Play",
  },
  {
    id: "mmorpgs",
    title: "MMORPGs",
    description: "Persistent shared universes, guilds, and cooperative raids.",
    href: "/games",
    iconKey: "users",
    accent: "indigo",
    group: "Play",
  },
  {
    id: "visual-novels",
    title: "Visual Novels",
    description: "Branching narrative experiences and narrative studios.",
    href: "/games",
    iconKey: "sparkles",
    accent: "gold",
    group: "Play",
  },
  {
    id: "gaming-communities",
    title: "Gaming Communities",
    description: "Moderated forums, fan wikis, and player discussion hubs.",
    href: "/explore",
    iconKey: "messageSquare",
    accent: "mint",
    group: "Community & Tools",
  },
  {
    id: "art-illustration",
    title: "Art & Illustration",
    description: "Creator portfolios, galleries, and illustration platforms.",
    href: "/explore",
    iconKey: "palette",
    accent: "violet",
    group: "Community & Tools",
  },
  {
    id: "entertainment-tools",
    title: "Entertainment Tools",
    description: "Trackers, schedules, and side-by-side comparison guides.",
    href: "/explore",
    iconKey: "wrench",
    accent: "cyan",
    group: "Community & Tools",
  },
] as const;

export const COLLECTION_CONCEPTS: readonly CollectionConcept[] = [
  {
    id: "beginner-anime",
    title: "Beginner-Friendly Anime Destinations",
    eyebrow: "Editorial Concept",
    description:
      "A future guided starting point comparing accessible licensed platforms, subtitle coverage, and discovery tools.",
    focusTags: ["Anime", "Starter Guide", "Official"],
    href: "/collections",
    accent: "cyan",
    isConcept: true,
  },
  {
    id: "world-of-manhwa",
    title: "Explore the World of Manhwa",
    eyebrow: "Editorial Concept",
    description:
      "Planned overview of vertical-scroll readers, official publishers, and cross-device reading experiences.",
    focusTags: ["Manga", "Manhwa", "Readers"],
    href: "/collections",
    accent: "violet",
    isConcept: true,
  },
  {
    id: "new-gaming-universes",
    title: "Discover New Gaming Universes",
    eyebrow: "Editorial Concept",
    description:
      "Planned map across anime RPGs, MMORPGs, visual novels, and browser-friendly adventures for every platform.",
    focusTags: ["RPGs", "MMORPGs", "Multi-platform"],
    href: "/collections",
    accent: "indigo",
    isConcept: true,
  },
  {
    id: "web-novel-platforms",
    title: "Explore Web Novel Platforms",
    eyebrow: "Editorial Concept",
    description:
      "Planned directory comparing light novel storefronts, serialized reading hubs, and community recommendation lists.",
    focusTags: ["Novels", "Light Novels", "Lore"],
    href: "/collections",
    accent: "gold",
    isConcept: true,
  },
] as const;
