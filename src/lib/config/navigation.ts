export interface NavItem {
  label: string;
  href: string;
  description: string;
}

export interface FooterColumn {
  title: string;
  links: Array<{
    label: string;
    href: string;
    note?: string;
  }>;
}

/**
 * Primary General navigation links — all routes implemented as of Phase 3.
 */
export const PRIMARY_NAV_ITEMS: readonly NavItem[] = [
  {
    label: "Home",
    href: "/",
    description: "OtakuAtlas General homepage",
  },
  {
    label: "Explore",
    href: "/explore",
    description: "Browse categories, realms, and preview directories",
  },
  {
    label: "Anime",
    href: "/anime",
    description: "Official anime platforms, trackers, and communities",
  },
  {
    label: "Manga",
    href: "/manga",
    description: "Manga, manhwa, manhua, and digital comics",
  },
  {
    label: "Novels",
    href: "/novels",
    description: "Web novels, light novels, and reading communities",
  },
  {
    label: "Games",
    href: "/games",
    description: "Anime-inspired games, storefronts, and hubs",
  },
  {
    label: "Trending",
    href: "/trending",
    description: "Illustrative editorial spotlight board",
  },
  {
    label: "Collections",
    href: "/collections",
    description: "Editorial starter guides and curated concepts",
  },
] as const;

export const FOOTER_COLUMNS: readonly FooterColumn[] = [
  {
    title: "Discover",
    links: [
      { label: "Home", href: "/" },
      { label: "Explore Directory", href: "/explore" },
      { label: "All Categories", href: "/categories" },
      { label: "Trending", href: "/trending" },
      { label: "New Discoveries", href: "/new" },
      { label: "Collections", href: "/collections" },
    ],
  },
  {
    title: "Realms",
    links: [
      { label: "Anime", href: "/anime" },
      { label: "Manga & Manhwa", href: "/manga" },
      { label: "Novels", href: "/novels" },
      { label: "Games", href: "/games" },
    ],
  },
  {
    title: "OtakuAtlas",
    links: [
      { label: "About", href: "/about" },
      { label: "Submit a Discovery", href: "/submit" },
      { label: "Saved Bookmarks", href: "/bookmarks" },
      { label: "Account", href: "/account" },
      { label: "Contact", href: "/about#principles", note: "Placeholder" },
      { label: "Privacy", href: "/about#principles", note: "Placeholder" },
      { label: "Terms", href: "/about#principles", note: "Placeholder" },
    ],
  },
] as const;
