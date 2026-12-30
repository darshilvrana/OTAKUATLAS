import type { Metadata } from "next";
import { ArrowRight, Calendar, Globe2, MessageSquare, MonitorSmartphone, Tv } from "lucide-react";
import Link from "next/link";
import {
  DirectoryListingCard,
  EditorialCollectionCard,
  FeaturedDirectoryCard,
  PreviewNoticeBanner,
} from "@/components/discovery/discovery-cards";
import { UrlCatalogBrowser } from "@/components/discovery/url-catalog-browser";
import { PageCta } from "@/components/discovery/page-cta";
import { PageHero } from "@/components/discovery/page-hero";
import { PageContainer, SectionContainer } from "@/components/layout/containers";
import { Badge } from "@/components/ui/feedback";
import { SectionHeading } from "@/components/ui/surface";
import {
  DIRECTORY_COLLECTIONS,
  getListingsByRealm,
  getUniqueOptions,
} from "@/lib/data/directory";
import { parseSearchParams } from "@/lib/search/params";
import { executeCatalogSearch } from "@/server/search/search-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Anime Discovery",
  description:
    "Discover official anime streaming platforms, tracking databases, release calendars, and safe SFW communities with OtakuAtlas.",
  openGraph: {
    title: "Anime Discovery | OtakuAtlas",
    description:
      "Discover official anime streaming platforms, tracking databases, release calendars, and safe SFW communities with OtakuAtlas.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Anime Discovery | OtakuAtlas",
    description:
      "Discover official anime streaming platforms, tracking databases, release calendars, and safe SFW communities with OtakuAtlas.",
  },
};

export default async function AnimePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const parsed = parseSearchParams(await searchParams, {
    type: "ANIME",
    pageSize: 9,
  });
  const searchResult = await executeCatalogSearch(parsed);

  const animeItems = getListingsByRealm("anime");
  const streaming = animeItems
    .filter((i) => i.categories?.includes("anime-streaming-platforms") && i.subcategory === "Streaming")
    .slice(0, 4);
  const tools = animeItems
    .filter((i) => i.categories?.includes("anime-discovery-tools"))
    .slice(0, 6);
  const communities = animeItems
    .filter((i) => i.categories?.includes("anime-communities"))
    .slice(0, 3);
  const languages = getUniqueOptions(animeItems, (i) => i.supportedLanguages);
  const platforms = getUniqueOptions(animeItems, (i) => i.supportedPlatforms);
  const animeCollections = DIRECTORY_COLLECTIONS.filter(
    (c) => c.realm === "anime" || c.focusTags.includes("Anime"),
  );

  return (
    <>
      <PageHero
        variant="aurora"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Explore", href: "/explore" },
          { label: "Anime" },
        ]}
        eyebrow="Anime Realm · Official Only"
        eyebrowVariant="cyan"
        title={
          <>
            Enter the World of{" "}
            <span className="oa-text-gradient-brand">Anime.</span>
          </>
        }
        description="Discover anime platforms, tracking tools and communities that bring your favourite worlds closer."
        imageSrc="/images/discovery-anime.svg"
        imageAlt="Original celestial sky citadel beneath glowing cyan and violet aurora ribbons"
        actions={
          <>
            <Link
              href="#directory"
              className="inline-flex h-11 min-h-[44px] items-center gap-2 rounded-lg bg-brand-primary px-5 text-sm font-medium text-text-on-brand shadow-glow-indigo transition hover:bg-brand-primary-hover"
            >
              Browse Platforms
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/manga"
              className="oa-glass inline-flex h-11 min-h-[44px] items-center rounded-lg border border-border-strong px-5 text-sm font-medium text-text-primary hover:border-accent-cyan/60 hover:text-accent-cyan"
            >
              Explore Manga Next
            </Link>
          </>
        }
        aside={
          <div className="oa-glass space-y-4 rounded-2xl border border-accent-cyan/25 p-6 shadow-card">
            <p className="font-mono text-[11px] tracking-[0.14em] text-accent-cyan uppercase">
              Discovery Scope
            </p>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-border-subtle bg-bg-main/60 p-3.5">
                <Tv className="h-4 w-4 text-accent-cyan" aria-hidden="true" />
                <p className="mt-2 font-display text-sm font-semibold text-text-primary">
                  Official Streams
                </p>
                <p className="mt-0.5 text-text-muted">Links out — never hosted here</p>
              </div>
              <div className="rounded-xl border border-border-subtle bg-bg-main/60 p-3.5">
                <Calendar className="h-4 w-4 text-accent-gold" aria-hidden="true" />
                <p className="mt-2 font-display text-sm font-semibold text-text-primary">
                  Trackers & Calendars
                </p>
                <p className="mt-0.5 text-text-muted">Seasonal planning tools</p>
              </div>
            </div>
            <p className="text-[11px] leading-relaxed text-text-muted">
              OtakuAtlas does not host, embed, or stream anime episodes. All
              future verified entries point strictly to legitimate official
              destinations.
            </p>
          </div>
        }
      />

      {/* Featured Anime Platforms */}
      <SectionContainer>
        <PageContainer className="space-y-7">
          <SectionHeading
            eyebrow="Spotlight"
            title="Featured Anime Platforms"
            description="Official streaming services and regional distributors across global and Asian territories."
          />
          <PreviewNoticeBanner message="Verified official anime destinations from the canonical OtakuAtlas dataset. Catalog availability varies by country; Cloudflare-gated sites are transparently flagged Manual Check rather than bypassed." />
          <div className="grid gap-5 md:grid-cols-2">
            {streaming.map((item) => (
              <FeaturedDirectoryCard key={item.id} item={item} />
            ))}
          </div>
        </PageContainer>
      </SectionContainer>

      {/* Filterable Anime Directory */}
      <SectionContainer id="directory" className="scroll-mt-20 border-y border-border-subtle bg-bg-secondary/50">
        <PageContainer className="space-y-8">
          <SectionHeading
            eyebrow="Interactive Directory"
            title="Filter Anime Destinations"
            description="Filter verified anime platforms, studios, calendars, trackers, and communities by platform, language, service type, region, and pricing."
          />
          <UrlCatalogBrowser
            basePath="/anime"
            lockedType="ANIME"
            result={searchResult}
            searchPlaceholder="Search anime platforms, trackers, or communities..."
            showDateFilter
          />
        </PageContainer>
      </SectionContainer>

      {/* Tracking Tools & Communities */}
      <SectionContainer id="tools" className="scroll-mt-20">
        <PageContainer className="space-y-12">
          <div className="space-y-6">
            <SectionHeading
              eyebrow="Companions"
              title="Anime Discovery & Tracking Tools"
              description="Metadata archives, broadcast timetables, and studio reference resources."
            />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {tools.map((item) => (
                <DirectoryListingCard key={item.id} item={item} />
              ))}
            </div>
          </div>

          <div id="communities" className="scroll-mt-20 space-y-6">
            <SectionHeading
              eyebrow="SFW Discussion"
              title="Anime Communities"
              description="Moderated spaces for seasonal discussion, episode threads, and recommendations."
            />
            <div className="grid gap-5 md:grid-cols-2">
              {communities.map((item) => (
                <DirectoryListingCard key={item.id} item={item} />
              ))}
              <div className="flex flex-col justify-between rounded-xl border border-dashed border-border-strong bg-bg-secondary/60 p-6">
                <MessageSquare className="h-6 w-6 text-accent-mint" aria-hidden="true" />
                <div className="mt-4 space-y-1.5">
                  <h3 className="font-display text-base font-semibold text-text-primary">
                    Know a great SFW anime community?
                  </h3>
                  <p className="text-sm text-text-secondary">
                    Check the upcoming community submission preview form to see
                    what details we evaluate.
                  </p>
                </div>
                <Link
                  href="/submit"
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-accent-cyan hover:underline"
                >
                  Open Submission Preview
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </PageContainer>
      </SectionContainer>

      {/* Platform & Language Overview */}
      <SectionContainer className="border-y border-border-subtle bg-bg-secondary/45">
        <PageContainer className="grid gap-6 md:grid-cols-2">
          <div className="rounded-xl border border-border bg-surface-card p-6">
            <div className="flex items-center gap-2 text-accent-cyan">
              <MonitorSmartphone className="h-5 w-5" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-text-primary">
                Browse by Platform Availability
              </h2>
            </div>
            <p className="mt-2 text-xs text-text-muted">
              Supported platforms present across verified anime entries.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {platforms.map((p) => (
                <Badge key={p} variant="cyan">
                  {p}
                </Badge>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-surface-card p-6">
            <div className="flex items-center gap-2 text-brand-secondary">
              <Globe2 className="h-5 w-5" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-text-primary">
                Browse by Language
              </h2>
            </div>
            <p className="mt-2 text-xs text-text-muted">
              Languages present across verified anime destinations (regional sub/dub availability varies per title).
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {languages.map((l) => (
                <Badge key={l} variant="violet">
                  {l}
                </Badge>
              ))}
            </div>
          </div>
        </PageContainer>
      </SectionContainer>

      {/* Curated Collections */}
      <SectionContainer>
        <PageContainer className="space-y-8">
          <SectionHeading
            eyebrow="Related Guides"
            title="Curated Anime Collections"
            description="Editorial collection concepts linking anime platforms with companion tools."
          />
          <div className="grid gap-5 md:grid-cols-2">
            {animeCollections.map((col) => (
              <EditorialCollectionCard key={col.id} collection={col} />
            ))}
          </div>
        </PageContainer>
      </SectionContainer>

      <PageCta
        eyebrow="Related Discoveries"
        title="Ready to read the stories behind the shows?"
        description="Continue into official manga, manhwa, light novels, or anime-inspired games."
        primaryLabel="Explore Manga & Manhwa"
        primaryHref="/manga"
        secondaryLabel="Explore Games"
        secondaryHref="/games"
      />
    </>
  );
}
