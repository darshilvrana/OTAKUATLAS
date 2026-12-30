import type { Metadata } from "next";
import { ArrowRight, Gamepad2, Globe, Monitor, Smartphone, Sparkles, Swords, Users } from "lucide-react";
import Link from "next/link";
import {
  EditorialCollectionCard,
  FeaturedDirectoryCard,
  PreviewNoticeBanner,
} from "@/components/discovery/discovery-cards";
import { UrlCatalogBrowser } from "@/components/discovery/url-catalog-browser";
import { PageCta } from "@/components/discovery/page-cta";
import { PageHero } from "@/components/discovery/page-hero";
import { PageContainer, SectionContainer } from "@/components/layout/containers";
import { SectionHeading } from "@/components/ui/surface";
import { DIRECTORY_COLLECTIONS, getListingsByRealm } from "@/lib/data/directory";
import { parseSearchParams } from "@/lib/search/params";
import { executeCatalogSearch } from "@/server/search/search-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Gaming Discovery",
  description:
    "Discover anime-inspired RPGs, MMORPGs, PC, mobile, browser, visual novel, and indie gaming destinations on OtakuAtlas.",
  openGraph: {
    title: "Gaming Discovery | OtakuAtlas",
    description:
      "Discover anime-inspired RPGs, MMORPGs, PC, mobile, browser, visual novel, and indie gaming destinations on OtakuAtlas.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Gaming Discovery | OtakuAtlas",
    description:
      "Discover anime-inspired RPGs, MMORPGs, PC, mobile, browser, visual novel, and indie gaming destinations on OtakuAtlas.",
  },
};

const GAME_BANDS = [
  { label: "PC Gaming", icon: Monitor, detail: "Official desktop storefronts & launchers" },
  { label: "Mobile Gaming", icon: Smartphone, detail: "Android & iOS store releases" },
  { label: "Browser Games", icon: Globe, detail: "Zero-install instant play worlds" },
  { label: "Anime RPGs", icon: Swords, detail: "Action & turn-based epics" },
  { label: "Gacha Games", icon: Sparkles, detail: "Collector RPGs with transparent notes" },
  { label: "MMORPGs", icon: Users, detail: "Persistent guild-based universes" },
  { label: "Visual Novels", icon: Gamepad2, detail: "Strictly SFW branching narratives" },
  { label: "Indie Games", icon: Sparkles, detail: "Creative independent releases" },
] as const;

export default async function GamesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const parsed = parseSearchParams(await searchParams, {
    type: "GAME",
    pageSize: 6,
  });
  const searchResult = await executeCatalogSearch(parsed);

  const gameItems = getListingsByRealm("games");
  const featured = [
    gameItems.find((i) => i.id === "gm-rpg-slot"),
    gameItems.find((i) => i.id === "gm-indie-slot"),
  ].filter((item) => item !== undefined);

  const gameCollections = DIRECTORY_COLLECTIONS.filter(
    (c) => c.realm === "games",
  );

  return (
    <>
      <PageHero
        variant="grid"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Explore", href: "/explore" },
          { label: "Games" },
        ]}
        eyebrow="Gaming Library · Multi-Platform"
        eyebrowVariant="brand"
        title={
          <>
            Find Your Next{" "}
            <span className="oa-text-gradient-brand">Gaming Universe.</span>
          </>
        }
        description="Explore games, gaming platforms, communities and new worlds waiting to be played."
        imageSrc="/images/discovery-games.svg"
        imageAlt="Floating geometric crystal monolith island etched with glowing cyan circuits"
        actions={
          <>
            <Link
              href="#explorer"
              className="inline-flex h-11 min-h-[44px] items-center gap-2 rounded-lg bg-brand-primary px-5 text-sm font-medium text-text-on-brand shadow-glow-indigo transition hover:bg-brand-primary-hover"
            >
              Launch Game Explorer
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/collections"
              className="oa-glass inline-flex h-11 min-h-[44px] items-center rounded-lg border border-border-strong px-5 text-sm font-medium text-text-primary hover:border-accent-cyan/60 hover:text-accent-cyan"
            >
              Gaming Collections
            </Link>
          </>
        }
      />

      {/* Featured Games & Platforms */}
      <SectionContainer>
        <PageContainer className="space-y-7">
          <SectionHeading
            eyebrow="Featured Worlds"
            title="Featured Games & Platforms"
            description="Illustrative slots highlighting RPGs, indie showcases, storefronts, and companion tools."
          />
          <PreviewNoticeBanner message="No real-time player counts, review scores, or live rankings are claimed here. Entries represent typed illustrative slots ready for verified Phase 6 data." />
          <div className="grid gap-5 md:grid-cols-2">
            {featured.map((item) => (
              <FeaturedDirectoryCard key={item.id} item={item} />
            ))}
          </div>
        </PageContainer>
      </SectionContainer>

      {/* Gaming Lanes Overview */}
      <SectionContainer className="border-y border-border-subtle bg-bg-secondary/50">
        <PageContainer className="space-y-8">
          <SectionHeading
            eyebrow="Ten Ways To Play"
            title="Platforms, Genres & Communities"
            description="From desktop launchers and mobile RPGs to browser adventures, MMORPGs, visual novels, and indie gems."
          />
          <div className="grid grid-cols-1 gap-3.5 min-[360px]:grid-cols-2 sm:grid-cols-4">
            {GAME_BANDS.map(({ label, icon: Icon, detail }) => (
              <a
                key={label}
                href="#explorer"
                className="group rounded-xl border border-border bg-surface-card p-4 transition hover:-translate-y-0.5 hover:border-brand-primary/60 hover:shadow-glow-indigo"
              >
                <Icon
                  className="h-5 w-5 text-accent-cyan transition-transform group-hover:scale-105"
                  aria-hidden="true"
                />
                <h3 className="mt-3 font-display text-sm font-semibold text-text-primary">
                  {label}
                </h3>
                <p className="mt-1 text-xs text-text-muted">{detail}</p>
              </a>
            ))}
          </div>
        </PageContainer>
      </SectionContainer>

      {/* Multi-Facet Game & Platform Explorer */}
      <SectionContainer id="explorer" className="scroll-mt-20">
        <PageContainer className="space-y-8">
          <SectionHeading
            eyebrow="Multi-Facet Filter"
            title="Explore Games, Communities & Tools"
            description="Filter preview slots by PC, Android, iOS, Browser, Console, access model, play mode, and genre."
          />
          <UrlCatalogBrowser
            basePath="/games"
            lockedType="GAME"
            result={searchResult}
            searchPlaceholder="Search RPGs, MMORPGs, visual novels, indie games, or tools..."
            showDateFilter
          />
        </PageContainer>
      </SectionContainer>

      {/* Communities & Discovery Tools callout */}
      <SectionContainer id="communities" className="scroll-mt-20 border-t border-border-subtle bg-bg-secondary/45">
        <PageContainer className="space-y-8">
          <SectionHeading
            eyebrow="Curated Gaming"
            title="Curated Gaming Collections"
            description="Editorial collection concepts pairing anime RPGs, indie studios, and multi-platform worlds."
          />
          <div className="grid gap-5 md:grid-cols-3">
            {gameCollections.map((col) => (
              <EditorialCollectionCard key={col.id} collection={col} />
            ))}
          </div>
        </PageContainer>
      </SectionContainer>

      <PageCta
        eyebrow="Complete The Atlas"
        title="Looking for more entertainment categories?"
        description="Browse all twenty-two General (SFW) categories across watch, read, play, communities, and tools."
        primaryLabel="Open Category Directory"
        primaryHref="/categories"
        secondaryLabel="View Trending Preview"
        secondaryHref="/trending"
      />
    </>
  );
}
