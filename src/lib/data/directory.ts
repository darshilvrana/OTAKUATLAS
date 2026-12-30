/**
 * OtakuAtlas General (SFW) Directory Data Facade
 *
 * Single canonical source of truth:
 * - `DIRECTORY_LISTINGS` is backed directly by the verified canonical dataset
 *   in `data/catalog/sources/entries.json` via `src/lib/catalog/load-entries.ts`.
 * - The exact same dataset feeds the idempotent PostgreSQL seed importer in
 *   `src/db/seed/import-catalog.ts` once Neon PostgreSQL is connected.
 * - `ALL_CATEGORIES` preserves the exact 22 General taxonomy categories.
 * - Strictly General / SFW only. No fabricated ratings, traffic, or partnerships.
 */

import { REAL_DIRECTORY_LISTINGS } from "@/lib/catalog/load-entries";
import type {
  DirectoryCategory,
  DirectoryCollection,
  DirectoryListing,
} from "@/types/directory";

export const DIRECTORY_LISTINGS: readonly DirectoryListing[] =
  REAL_DIRECTORY_LISTINGS;

/**
 * Full General (SFW) category taxonomy — exact 22 categories across 3 groups.
 */
export const ALL_CATEGORIES: readonly DirectoryCategory[] = [
  // WATCH & READ (8)
  {
    id: "anime-streaming-platforms",
    slug: "anime-streaming-platforms",
    title: "Anime Streaming Platforms",
    description: "Official simulcast destinations, archives, and regional viewing guides.",
    group: "Watch & Read",
    href: "/anime",
    accent: "cyan",
    iconKey: "tv",
  },
  {
    id: "anime-discovery-tools",
    slug: "anime-discovery-tools",
    title: "Anime Discovery Tools",
    description: "Databases, seasonal calendars, and studio reference utilities.",
    group: "Watch & Read",
    href: "/anime#tools",
    accent: "indigo",
    iconKey: "compass",
  },
  {
    id: "manga-platforms",
    slug: "manga-platforms",
    title: "Manga Platforms",
    description: "Licensed publisher readers, simulpub apps, and volume stores.",
    group: "Watch & Read",
    href: "/manga",
    accent: "violet",
    iconKey: "bookOpen",
  },
  {
    id: "manhwa-platforms",
    slug: "manhwa-platforms",
    title: "Manhwa Platforms",
    description: "Official vertical-scroll Korean comics and full-color webtoons.",
    group: "Watch & Read",
    href: "/manga#formats",
    accent: "cyan",
    iconKey: "bookMarked",
  },
  {
    id: "manhua-platforms",
    slug: "manhua-platforms",
    title: "Manhua Platforms",
    description: "Licensed Chinese manhua readers and translated digital catalogs.",
    group: "Watch & Read",
    href: "/manga#formats",
    accent: "gold",
    iconKey: "scrollText",
  },
  {
    id: "web-novel-platforms",
    slug: "web-novel-platforms",
    title: "Web Novel Platforms",
    description: "Serialized web fiction hubs and ongoing online story catalogs.",
    group: "Watch & Read",
    href: "/novels",
    accent: "gold",
    iconKey: "library",
  },
  {
    id: "light-novel-platforms",
    slug: "light-novel-platforms",
    title: "Light Novel Platforms",
    description: "Official translated light novel imprints and digital volumes.",
    group: "Watch & Read",
    href: "/novels#catalog",
    accent: "violet",
    iconKey: "feather",
  },
  {
    id: "digital-books",
    slug: "digital-books",
    title: "Digital Books",
    description: "E-reader storefronts supporting illustrated novels and graphic books.",
    group: "Watch & Read",
    href: "/novels#catalog",
    accent: "indigo",
    iconKey: "book",
  },

  // PLAY (8)
  {
    id: "pc-games",
    slug: "pc-games",
    title: "PC Games",
    description: "Official desktop storefronts, launchers, and full-featured worlds.",
    group: "Play",
    href: "/games#explorer",
    accent: "indigo",
    iconKey: "monitor",
  },
  {
    id: "mobile-games",
    slug: "mobile-games",
    title: "Mobile Games",
    description: "Touch-friendly anime-inspired adventures on Android and iOS.",
    group: "Play",
    href: "/games#explorer",
    accent: "cyan",
    iconKey: "smartphone",
  },
  {
    id: "browser-games",
    slug: "browser-games",
    title: "Browser Games",
    description: "Instant-play web games needing no desktop installer.",
    group: "Play",
    href: "/games#explorer",
    accent: "mint",
    iconKey: "globe",
  },
  {
    id: "anime-rpgs",
    slug: "anime-rpgs",
    title: "Anime RPGs",
    description: "Story-rich action and turn-based role-playing universes.",
    group: "Play",
    href: "/games#explorer",
    accent: "violet",
    iconKey: "swords",
  },
  {
    id: "gacha-games",
    slug: "gacha-games",
    title: "Gacha Games",
    description: "Free-to-play collector RPGs with transparent model notes.",
    group: "Play",
    href: "/games#explorer",
    accent: "gold",
    iconKey: "sparkles",
  },
  {
    id: "mmorpgs",
    slug: "mmorpgs",
    title: "MMORPGs",
    description: "Persistent online worlds built around guilds, quests, and raids.",
    group: "Play",
    href: "/games#explorer",
    accent: "indigo",
    iconKey: "users",
  },
  {
    id: "visual-novels",
    slug: "visual-novels",
    title: "Visual Novels",
    description: "SFW interactive narrative games with illustration and branching plots.",
    group: "Play",
    href: "/games#explorer",
    accent: "violet",
    iconKey: "gamepad2",
  },
  {
    id: "indie-games",
    slug: "indie-games",
    title: "Indie Games",
    description: "Creative independent releases across stylized genres.",
    group: "Play",
    href: "/games#explorer",
    accent: "mint",
    iconKey: "layers",
  },

  // COMMUNITY & TOOLS (6)
  {
    id: "anime-communities",
    slug: "anime-communities",
    title: "Anime Communities",
    description: "Moderated episode discussions, fan clubs, and safe SFW forums.",
    group: "Community & Tools",
    href: "/anime#communities",
    accent: "mint",
    iconKey: "messageSquare",
  },
  {
    id: "manga-communities",
    slug: "manga-communities",
    title: "Manga Communities",
    description: "Reading clubs, official release discussions, and recommendation hubs.",
    group: "Community & Tools",
    href: "/manga#communities",
    accent: "violet",
    iconKey: "users",
  },
  {
    id: "gaming-communities",
    slug: "gaming-communities",
    title: "Gaming Communities",
    description: "Player wikis, build guides, and cooperative discussion hubs.",
    group: "Community & Tools",
    href: "/games#communities",
    accent: "cyan",
    iconKey: "messageSquare",
  },
  {
    id: "art-illustration",
    slug: "art-illustration",
    title: "Art & Illustration",
    description: "Creator portfolios, galleries, and illustration reference communities.",
    group: "Community & Tools",
    href: "/explore#interests",
    accent: "violet",
    iconKey: "palette",
  },
  {
    id: "entertainment-trackers",
    slug: "entertainment-trackers",
    title: "Entertainment Trackers",
    description: "Watchlists, reading logs, and release-schedule organizers.",
    group: "Community & Tools",
    href: "/explore#interests",
    accent: "gold",
    iconKey: "calendarCheck",
  },
  {
    id: "discovery-tools",
    slug: "discovery-tools",
    title: "Discovery Tools",
    description: "Side-by-side platform guides and curated recommendation helpers.",
    group: "Community & Tools",
    href: "/explore",
    accent: "cyan",
    iconKey: "wrench",
  },
];

function countByCategories(slugs: readonly string[]): number {
  const wanted = new Set(slugs);
  return DIRECTORY_LISTINGS.filter(
    (item) =>
      item.categories?.some((c) => wanted.has(c)) ??
      wanted.has(item.category.toLowerCase().replace(/[^a-z0-9]+/g, "-")),
  ).length;
}

export const DIRECTORY_COLLECTIONS: readonly DirectoryCollection[] = [
  {
    id: "col-beginner-anime",
    slug: "beginner-friendly-anime-destinations",
    title: "Beginner-Friendly Anime Destinations",
    description:
      "Start exploring licensed anime streaming providers, seasonal calendars, and studio archives.",
    category: "Anime",
    realm: "anime",
    coverImage: "/images/discovery-anime.svg",
    coverAlt: "Floating sky citadel under cyan and violet aurora ribbons",
    accent: "cyan",
    focusTags: ["Official", "Streaming", "Anime"],
    entryCount: countByCategories(["anime-streaming-platforms", "anime-discovery-tools"]),
    statusLabel: "Curated",
    targetHref: "/explore?category=anime-streaming-platforms#results",
  },
  {
    id: "col-world-manhwa",
    slug: "explore-the-world-of-manhwa",
    title: "Explore the World of Manhwa",
    description:
      "Official vertical-scroll Korean webtoon readers and licensed mobile-first digital comic portals.",
    category: "Manga & Manhwa",
    realm: "manga",
    coverImage: "/images/discovery-manga.svg",
    coverAlt: "Crescent pavilion framed by cosmic violet ink trails",
    accent: "violet",
    focusTags: ["Manhwa", "Vertical Scroll", "Official"],
    entryCount: countByCategories(["manhwa-platforms"]),
    statusLabel: "Curated",
    targetHref: "/explore?category=manhwa-platforms#results",
  },
  {
    id: "col-gaming-universes",
    slug: "discover-new-gaming-universes",
    title: "Discover New Gaming Universes",
    description:
      "Navigate official PC storefronts, persistent MMORPGs, instant browser titles, and mobile RPG hubs.",
    category: "Games",
    realm: "games",
    coverImage: "/images/discovery-games.svg",
    coverAlt: "Floating geometric crystal monolith glowing with cyan circuits",
    accent: "indigo",
    focusTags: ["PC", "Mobile", "MMORPGs"],
    entryCount: countByCategories(["pc-games", "mmorpgs", "browser-games"]),
    statusLabel: "Curated",
    targetHref: "/explore?category=pc-games#results",
  },
  {
    id: "col-web-novels",
    slug: "web-novel-discovery",
    title: "Web Novel & Light Novel Discovery",
    description:
      "Official light novel imprints, independent original fiction portals, and major Japanese/Korean/Chinese platforms.",
    category: "Novels",
    realm: "novels",
    coverImage: "/images/discovery-novels.svg",
    coverAlt: "Starry celestial archive hall with glowing golden astrolabe rings",
    accent: "gold",
    focusTags: ["Web Novels", "Light Novels", "Official"],
    entryCount: countByCategories(["web-novel-platforms", "light-novel-platforms"]),
    statusLabel: "Curated",
    targetHref: "/explore?category=light-novel-platforms#results",
  },
  {
    id: "col-anime-gaming",
    slug: "anime-gaming-adventures",
    title: "Anime Gaming Adventures",
    description:
      "Story-driven JRPGs, stylized action RPGs, and strictly SFW visual novel studios and databases.",
    category: "Games",
    realm: "games",
    coverImage: "/images/discovery-games.svg",
    coverAlt: "Floating geometric crystal monolith glowing with cyan circuits",
    accent: "violet",
    focusTags: ["Anime RPGs", "Visual Novels", "Story"],
    entryCount: countByCategories(["anime-rpgs", "visual-novels"]),
    statusLabel: "Curated",
    targetHref: "/explore?category=anime-rpgs#results",
  },
  {
    id: "col-fan-communities",
    slug: "communities-for-entertainment-fans",
    title: "Communities for Entertainment Fans",
    description:
      "Moderated forums, encyclopedias, reading clubs, theorycraft wikis, and artist showcase hubs.",
    category: "Communities",
    realm: "community",
    coverImage: "/images/collections-constellation.svg",
    coverAlt: "Interconnected luminous constellation nodes in deep indigo space",
    accent: "mint",
    focusTags: ["Communities", "Wikis", "SFW"],
    entryCount: countByCategories(["anime-communities", "manga-communities", "gaming-communities"]),
    statusLabel: "Curated",
    targetHref: "/explore?category=gaming-communities#results",
  },
  {
    id: "col-indie-games",
    slug: "discover-independent-games",
    title: "Discover Independent Games",
    description:
      "Creator-owned marketplaces, acclaimed indie studios, open-source engines, and boutique publishers.",
    category: "Indie Games",
    realm: "games",
    coverImage: "/images/promo-worlds.svg",
    coverAlt: "Four floating islands linked by starlight bridges across cosmic twilight",
    accent: "mint",
    focusTags: ["Indie", "PC", "Browser"],
    entryCount: countByCategories(["indie-games"]),
    statusLabel: "Curated",
    targetHref: "/explore?category=indie-games#results",
  },
  {
    id: "col-digital-reading",
    slug: "digital-reading-destinations",
    title: "Digital Reading Destinations",
    description:
      "Official ebook storefronts, public library lending apps, DRM-free classic archives, and comic shops.",
    category: "Reading",
    realm: "manga",
    coverImage: "/images/discovery-novels.svg",
    coverAlt: "Starry celestial archive hall with glowing golden astrolabe rings",
    accent: "cyan",
    focusTags: ["Manga", "Digital Books", "Libraries"],
    entryCount: countByCategories(["digital-books"]),
    statusLabel: "Curated",
    targetHref: "/explore?category=digital-books#results",
  },
];

export function getListingsByRealm(realm: DirectoryListing["realm"]) {
  return DIRECTORY_LISTINGS.filter((item) => item.realm === realm);
}

export function getListingsByCategory(categorySlug: string) {
  return DIRECTORY_LISTINGS.filter(
    (item) =>
      item.categories?.includes(categorySlug) ??
      item.category.toLowerCase().replace(/[^a-z0-9]+/g, "-") === categorySlug,
  );
}

export function getUniqueOptions(
  items: readonly DirectoryListing[],
  picker: (item: DirectoryListing) => readonly string[] | string | undefined,
): string[] {
  const set = new Set<string>();
  for (const item of items) {
    const val = picker(item);
    if (!val) continue;
    if (typeof val === "string") {
      set.add(val);
    } else {
      for (const v of val) set.add(v);
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}
