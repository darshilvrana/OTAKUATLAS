import type { Metadata } from "next";
import { ArrowRight, ArrowUpRight, Compass, Gamepad2, MessageSquare, Tv, Wrench } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
  DiscoveryCategoryTile,
  EditorialCollectionCard,
  FeaturedDirectoryCard,
  NewDirectoryCard,
  PreviewNoticeBanner,
} from "@/components/discovery/discovery-cards";
import { ExploreSearchBar } from "@/components/discovery/explore-search-bar";
import { PageCta } from "@/components/discovery/page-cta";
import { PageHero } from "@/components/discovery/page-hero";
import { UrlCatalogBrowser } from "@/components/discovery/url-catalog-browser";
import { PageContainer, SectionContainer } from "@/components/layout/containers";
import { SectionHeading } from "@/components/ui/surface";
import {
  ALL_CATEGORIES,
  DIRECTORY_COLLECTIONS,
  DIRECTORY_LISTINGS,
} from "@/lib/data/directory";
import { PROMO_MEDIA, QUICK_ADVENTURES } from "@/lib/data/home";
import { parseSearchParams } from "@/lib/search/params";
import { executeCatalogSearch } from "@/server/search/search-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Explore the Universe",
  description:
    "Browse legitimate anime, manga, novel, gaming, community, and entertainment tool destinations across the OtakuAtlas General directory.",
  openGraph: {
    title: "Explore the Universe | OtakuAtlas",
    description:
      "Browse legitimate anime, manga, novel, gaming, community, and entertainment tool destinations across the OtakuAtlas General directory.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Explore the Universe | OtakuAtlas",
    description:
      "Browse legitimate anime, manga, novel, gaming, community, and entertainment tool destinations across the OtakuAtlas General directory.",
  },
};

const INTEREST_GROUPS = [
  {
    title: "Watch & Read",
    description: "Official anime streamers, manga/manhwa readers, light novels, and e-books.",
    href: "/categories#watch-read",
    icon: Tv,
    count: "8 categories",
  },
  {
    title: "Play",
    description: "PC, mobile, browser, RPGs, MMORPGs, visual novels, and indie worlds.",
    href: "/categories#play",
    icon: Gamepad2,
    count: "8 categories",
  },
  {
    title: "Communities",
    description: "Moderated SFW fan hubs, reading clubs, player wikis, and art spaces.",
    href: "/categories#community-tools",
    icon: MessageSquare,
    count: "4 categories",
  },
  {
    title: "Entertainment Tools",
    description: "Watchlists, reading trackers, calendars, and comparison utilities.",
    href: "/categories#community-tools",
    icon: Wrench,
    count: "2 categories",
  },
] as const;

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const rawParams = await searchParams;
  const parsed = parseSearchParams(rawParams, { pageSize: 12 });
  const searchResult = await executeCatalogSearch(parsed);

  const pickBySlug = (slugs: readonly string[]) =>
    slugs
      .map((s) => DIRECTORY_LISTINGS.find((i) => i.slug === s))
      .filter((item): item is NonNullable<typeof item> => item !== undefined);

  const featured = pickBySlug([
    "anilist",
    "manga-plus",
    "j-novel-club",
    "genshin-impact",
  ]);

  const popularCategories = ALL_CATEGORIES.slice(0, 8);
  const recentSlots = pickBySlug(["omoi", "balor-games", "infinity-nikki"]);

  return (
    <>
      <PageHero
        variant="cosmos"
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Explore" }]}
        eyebrow="Main Discovery Hub"
        title={
          <>
            Explore the{" "}
            <span className="oa-text-gradient-brand">Universe.</span>
          </>
        }
        description="Discover entertainment destinations, explore new interests and find your next favourite world."
        imageSrc={PROMO_MEDIA.src}
        imageAlt={PROMO_MEDIA.alt}
        actions={<ExploreSearchBar initialQuery={parsed.q} />}
      />

      {/* Real Database-Backed Search & Discovery Explorer */}
      <SectionContainer id="results" className="scroll-mt-20 border-b border-border-subtle bg-bg-secondary/45">
        <PageContainer className="space-y-7">
          <SectionHeading
            eyebrow={searchResult.source === "database" ? "Live Search" : "Directory Search"}
            title="Search & Filter the Directory"
            description="Combine keyword search with content type, category, genre, tag, platform, sorting, and URL-backed pagination."
          />
          <UrlCatalogBrowser
            basePath="/explore"
            result={searchResult}
            showTypeFilter
            showDateFilter
          />
        </PageContainer>
      </SectionContainer>

      {/* Browse by Entertainment Type */}
      <SectionContainer>
        <PageContainer className="space-y-8">
          <SectionHeading
            eyebrow="Core Realms"
            title="Browse by Entertainment Type"
            description="Jump straight into a dedicated discovery experience for each major medium."
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {QUICK_ADVENTURES.map((realm) => (
              <Link
                key={realm.id}
                href={realm.href}
                className="group relative flex min-h-[210px] flex-col justify-end overflow-hidden rounded-xl border border-border bg-surface-card p-5 shadow-subtle transition hover:-translate-y-0.5 hover:border-accent-cyan/60 hover:shadow-glow-cyan"
              >
                <Image
                  src={realm.imageSrc}
                  alt={realm.imageAlt}
                  fill
                  unoptimized
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.06]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-bg-main via-bg-main/60 to-transparent"
                />
                <div className="relative space-y-1">
                  <p className="font-mono text-[10px] tracking-[0.12em] text-accent-cyan uppercase">
                    {realm.eyebrow}
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-xl font-semibold text-white">
                      {realm.title}
                    </h3>
                    <ArrowUpRight className="h-4 w-4 text-white/85" aria-hidden="true" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </PageContainer>
      </SectionContainer>

      {/* Discover by Interest */}
      <SectionContainer id="interests" className="border-y border-border-subtle bg-bg-secondary/50">
        <PageContainer className="space-y-8">
          <SectionHeading
            eyebrow="Atlas Taxonomy"
            title="Discover by Interest"
            description="Twenty-two strictly SFW General categories grouped into four approachable tracks."
            action={
              <Link
                href="/categories"
                className="inline-flex h-10 items-center gap-1.5 rounded-md border border-border bg-surface-card px-4 text-sm font-medium text-text-primary hover:border-accent-cyan/60 hover:text-accent-cyan"
              >
                All Categories
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            }
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {INTEREST_GROUPS.map(({ title, description, href, icon: Icon, count }) => (
              <Link
                key={title}
                href={href}
                className="group flex h-full flex-col rounded-xl border border-border bg-surface-card p-5 shadow-subtle transition hover:-translate-y-0.5 hover:border-brand-primary/60 hover:shadow-glow-indigo"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand-primary-soft text-accent-cyan">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-[10px] text-text-muted uppercase">
                    {count}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-text-primary">
                  {title}
                </h3>
                <p className="mt-1.5 flex-1 text-sm text-text-secondary">
                  {description}
                </p>
              </Link>
            ))}
          </div>
        </PageContainer>
      </SectionContainer>

      {/* Featured Discoveries */}
      <SectionContainer>
        <PageContainer className="space-y-7">
          <SectionHeading
            eyebrow="Editorial Selection"
            title="Featured Discoveries"
            description="Verified real destinations selected across anime, manga, light novels, and games."
          />
          <PreviewNoticeBanner message={`Showing ${DIRECTORY_LISTINGS.length} unique General (SFW) destinations from the canonical OtakuAtlas dataset (local JSON mode prior to Neon PostgreSQL connection).`} />
          <div className="grid gap-5 md:grid-cols-2">
            {featured.map((item) => (
              <FeaturedDirectoryCard key={item.id} item={item} />
            ))}
          </div>
        </PageContainer>
      </SectionContainer>

      {/* Popular Categories */}
      <SectionContainer className="border-t border-border-subtle bg-bg-secondary/45">
        <PageContainer className="space-y-8">
          <SectionHeading
            eyebrow="Key Destinations"
            title="Popular Categories"
            description="Core General categories across anime, reading, and gaming worlds."
            action={
              <Link
                href="/categories"
                className="inline-flex h-10 items-center gap-1.5 text-sm font-medium text-accent-cyan hover:underline"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                Browse full directory
              </Link>
            }
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {popularCategories.map((cat) => (
              <DiscoveryCategoryTile key={cat.id} category={cat} />
            ))}
          </div>
        </PageContainer>
      </SectionContainer>

      {/* Curated Collections */}
      <SectionContainer className="border-t border-border-subtle">
        <PageContainer className="space-y-8">
          <SectionHeading
            eyebrow="Curated Guides"
            title="Curated Collections"
            description="Editorial collections backed by live counts across our 22 General categories."
            action={
              <Link
                href="/collections"
                className="inline-flex h-10 items-center gap-1.5 rounded-md border border-border bg-surface-card px-4 text-sm font-medium text-text-primary hover:border-accent-cyan/60 hover:text-accent-cyan"
              >
                View All Collections
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            }
          />
          <div className="grid gap-5 md:grid-cols-3">
            {DIRECTORY_COLLECTIONS.slice(0, 3).map((col) => (
              <EditorialCollectionCard key={col.id} collection={col} />
            ))}
          </div>
        </PageContainer>
      </SectionContainer>

      {/* Recently Added */}
      <SectionContainer className="border-t border-border-subtle bg-bg-secondary/45">
        <PageContainer className="space-y-8">
          <SectionHeading
            eyebrow="Recently Checked"
            title="Recently Verified Destinations"
            description="Real destinations checked for live HTTPS availability and canonical domain updates (no fabricated publish dates)."
            action={
              <Link
                href="/new"
                className="inline-flex h-10 items-center gap-1.5 text-sm font-medium text-accent-mint hover:underline"
              >
                See New Discoveries
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            }
          />
          <div className="grid gap-5 md:grid-cols-3">
            {recentSlots.map((item) => (
              <NewDirectoryCard key={item.id} item={item} />
            ))}
          </div>
        </PageContainer>
      </SectionContainer>

      <PageCta
        eyebrow="Help Grow The Atlas"
        title="Know an official destination worth adding?"
        description="Explore our submission preview form to see the guidelines for legitimate General-edition platforms."
        primaryLabel="Preview Submission Form"
        primaryHref="/submit"
        secondaryLabel="About OtakuAtlas"
        secondaryHref="/about"
      />
    </>
  );
}
