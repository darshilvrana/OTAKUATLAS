import type { Metadata } from "next";
import { ArrowRight, Flame } from "lucide-react";
import Link from "next/link";
import {
  DiscoveryCategoryTile,
  EditorialCollectionCard,
  PreviewNoticeBanner,
} from "@/components/discovery/discovery-cards";
import { PageCta } from "@/components/discovery/page-cta";
import { PageHero } from "@/components/discovery/page-hero";
import { TrendingBoard } from "@/components/discovery/trending-board";
import { PageContainer, SectionContainer } from "@/components/layout/containers";
import { Badge, EmptyState, ErrorState } from "@/components/ui/feedback";
import { SectionHeading } from "@/components/ui/surface";
import { loadTrendingPageData } from "@/server/search/search-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Trending Across the Universe",
  description:
    "Editorial spotlight board curated in OtakuAtlas across anime, manga, novels, and games — never fabricated popularity metrics.",
  openGraph: {
    title: "Trending Across the Universe | OtakuAtlas",
    description:
      "Editorial spotlight board curated in OtakuAtlas across anime, manga, novels, and games — never fabricated popularity metrics.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Trending Across the Universe | OtakuAtlas",
    description:
      "Editorial spotlight board curated in OtakuAtlas across anime, manga, novels, and games — never fabricated popularity metrics.",
  },
};

export default async function TrendingPage() {
  const data = await loadTrendingPageData();

  return (
    <>
      <PageHero
        variant="editorial"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Explore", href: "/explore" },
          { label: "Trending" },
        ]}
        eyebrow="Editorial Spotlight Board"
        eyebrowVariant="violet"
        title={
          <>
            Trending Across the{" "}
            <span className="oa-text-gradient-brand">Universe.</span>
          </>
        }
        description="Explore curated destinations spotlighted by OtakuAtlas editors."
        imageSrc="/images/promo-worlds.svg"
        imageAlt="Four floating worlds linked by luminous starlight bridges"
        aside={
          <div className="oa-glass space-y-3 rounded-2xl border border-brand-secondary/35 p-6 shadow-card">
            <Badge variant="violet" icon={<Flame className="h-3 w-3" />}>
              Editorial Curation
            </Badge>
            <h2 className="font-display text-lg font-semibold text-text-primary">
              No Fabricated Popularity Claims
            </h2>
            <p className="text-xs leading-relaxed text-text-secondary sm:text-sm">
              Entries here come from active editorial placements — not measured
              visitor counts, click analytics, or automated popularity scores.
              Order numbers indicate editorial display position only.
            </p>
          </div>
        }
      />

      <SectionContainer>
        <PageContainer className="space-y-8">
          <SectionHeading
            eyebrow={data.source === "database" ? "Curated Placements" : "Preview Board"}
            title={
              data.source === "database"
                ? "Editorial Spotlight Selections"
                : "Illustrative Spotlight Entries"
            }
            description="Filter editorial selections by realm. Order numbers indicate display position only — not live traffic."
          />

          {data.source === "preview" && (
            <PreviewNoticeBanner message="DATABASE_URL is not configured — displaying editorial selections from the verified OtakuAtlas directory dataset. No visit counts, popularity scores, or live rankings are fabricated." />
          )}

          {data.source === "error" ? (
            <ErrorState
              title="Spotlight board temporarily unavailable"
              description={data.error ?? "Unable to load editorial placements right now."}
            />
          ) : data.placements.length === 0 ? (
            <EmptyState
              title="No editorial selections published yet"
              description="The live database is connected, and no active TRENDING_EDITORIAL placements have been configured in Admin Studio yet."
            />
          ) : (
            <TrendingBoard
              items={data.placements}
              isPreview={data.source === "preview"}
            />
          )}
        </PageContainer>
      </SectionContainer>

      {data.categories.length > 0 && (
        <SectionContainer className="border-y border-border-subtle bg-bg-secondary/50">
          <PageContainer className="space-y-8">
            <SectionHeading
              eyebrow="High-Interest Realms"
              title="Spotlight Categories"
              description="Active entertainment categories ready for exploration."
              action={
                <Link
                  href="/categories"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-accent-cyan hover:underline"
                >
                  All Categories
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              }
            />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {data.categories.map((cat) => (
                <DiscoveryCategoryTile key={cat.id} category={cat} />
              ))}
            </div>
          </PageContainer>
        </SectionContainer>
      )}

      {data.collections.length > 0 && (
        <SectionContainer>
          <PageContainer className="space-y-8">
            <SectionHeading
              eyebrow="Collections"
              title="Related Collections"
              description="Curated guides pairing closely related entertainment realms."
            />
            <div className="grid gap-5 md:grid-cols-3">
              {data.collections.map((col) => (
                <EditorialCollectionCard key={col.id} collection={col} />
              ))}
            </div>
          </PageContainer>
        </SectionContainer>
      )}

      <PageCta
        eyebrow="Keep Exploring"
        title="See newly added and recently updated entries"
        description="Visit New Discoveries for genuine chronological additions."
        primaryLabel="Open New Discoveries"
        primaryHref="/new"
        secondaryLabel="Explore Hub"
        secondaryHref="/explore"
      />
    </>
  );
}
