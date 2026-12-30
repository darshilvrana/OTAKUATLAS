export const SITE_CONFIG = {
  name: "OtakuAtlas",
  tagline: "Discover your next world.",
  description:
    "Premium anime-inspired discovery directory for exploring and comparing legitimate entertainment websites, platforms, games, and communities.",
  productScope: "general",
  defaultTheme: "dark",
  androidAppId: "com.otakuatlas.app",
} as const;

export type SiteConfig = typeof SITE_CONFIG;
