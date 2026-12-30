import type { Metadata } from "next";
import { ArrowRight, Book, Feather, Library, MessageSquare, Wrench } from "lucide-react";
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
  title: "Web Novels & Light Novels",
  description:
    "Explore web novel platforms, licensed light novel imprints, original fiction destinations, and reading tools with OtakuAtlas.",
  openGraph: {
    title: "Web Novels & Light Novels | OtakuAtlas",
    description:
      "Explore web novel platforms, licensed light novel imprints, original fiction destinations, and reading tools with OtakuAtlas.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Web Novels & Light Novels | OtakuAtlas",
    description:
      "Explore web novel platforms, licensed light novel imprints, original fiction destinations, and reading tools with OtakuAtlas.",
  },
};

const NOVEL_PILLARS = [
  { label: "Web Novels", note: "Ongoing serialized fiction", icon: Library },
  { label: "Light Novels", note: "Officially translated imprints", icon: Feather },
  { label: "Original Fiction", note: "Independent storytelling", icon: Book },
  { label: "Digital Books", note: "E-reader & tablet catalogs", icon: Book },
  { label: "Writing Communities", note: "Critique & worldbuilding", icon: MessageSquare },
  { label: "Reading Tools", note: "Logs & volume checklists", icon: Wrench },
] as const;

export default async function NovelsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const parsed = parseSearchParams(await searchParams, {
    type: "NOVEL",
    pageSize: 9,
  });
  const searchResult = await executeCatalogSearch(parsed);

  const novelItems = getListingsByRealm("novels");
  const featured = ["j-novel-club", "royal-road"]
    .map((s) => novelItems.find((i) => i.slug === s))
    .filter((i): i is NonNullable<typeof i> => i !== undefined);
  const novelCollections = DIRECTORY_COLLECTIONS.filter(
    (c) => c.realm === "novels" || c.focusTags.includes("Novels") || c.focusTags.includes("Light Novels"),
  );

  return (
    <>
      <PageHero
        variant="archive"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Explore", href: "/explore" },
          { label: "Novels" },
        ]}
        eyebrow="Literary Discovery Archive"
        eyebrowVariant="gold"
        title={
          <>
            Find Your Next{" "}
            <span className="oa-text-gradient-brand">Great Story.</span>
          </>
        }
        description="Explore web novel platforms, light novel destinations and communities built around storytelling."
        imageSrc="/images/discovery-novels.svg"
        imageAlt="Starry celestial archive hall with glowing golden astrolabe rings"
        actions={
          <>
            <Link
              href="#catalog"
              className="inline-flex h-11 min-h-[44px] items-center gap-2 rounded-lg bg-brand-primary px-5 text-sm font-medium text-text-on-brand shadow-glow-indigo transition hover:bg-brand-primary-hover"
            >
              Browse Novel Platforms
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/collections"
              className="oa-glass inline-flex h-11 min-h-[44px] items-center rounded-lg border border-border-strong px-5 text-sm font-medium text-text-primary hover:border-accent-gold/60 hover:text-accent-gold"
            >
              Reading Collections
            </Link>
          </>
        }
        aside={
          <div className="oa-glass rounded-2xl border border-accent-gold/25 p-6 shadow-card">
            <p className="font-mono text-[11px] tracking-[0.14em] text-accent-gold uppercase">
              Six Story Categories
            </p>
            <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {NOVEL_PILLARS.map(({ label, note, icon: Icon }) => (
                <li
                  key={label}
                  className="flex items-start gap-2.5 rounded-lg border border-border-subtle bg-bg-main/60 p-3"
                >
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-accent-gold" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-text-primary">
                      {label}
                    </span>
                    <span className="block text-[11px] text-text-muted">{note}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        }
      />

      {/* Featured Reading Platforms */}
      <SectionContainer>
        <PageContainer className="space-y-7">
          <SectionHeading
            eyebrow="Curated Spotlight"
            title="Featured Story Platforms"
            description="Official light novel imprints and established original web fiction communities."
          />
          <PreviewNoticeBanner message="No novel text is scraped or hosted here. Unverified third-party machine-translation aggregators are held unpublished in our review queue pending licensing and SFW confirmation." />
          <div className="grid gap-5 md:grid-cols-2">
            {featured.map((item) => (
              <FeaturedDirectoryCard key={item.id} item={item} />
            ))}
          </div>
        </PageContainer>
      </SectionContainer>

      {/* Filterable Catalog */}
      <SectionContainer id="catalog" className="scroll-mt-20 border-y border-border-subtle bg-bg-secondary/50">
        <PageContainer className="space-y-8">
          <SectionHeading
            eyebrow="Interactive Directory"
            title="Explore Reading Formats & Tools"
            description="Filter verified web novels, official light novel imprints, digital bookstores, and reading trackers by category, language, region, and access model."
          />
          <UrlCatalogBrowser
            basePath="/novels"
            lockedType="NOVEL"
            result={searchResult}
            searchPlaceholder="Search web novels, light novels, e-books, or writing guilds..."
            showDateFilter
          />
        </PageContainer>
      </SectionContainer>

      {/* Curated Collections */}
      <SectionContainer>
        <PageContainer className="space-y-8">
          <SectionHeading
            eyebrow="Literary Guides"
            title="Curated Novel Collections"
            description="Editorial collection concepts designed for discovering serialized fiction and digital libraries."
          />
          <div className="grid gap-5 md:grid-cols-2">
            {novelCollections.map((col) => (
              <EditorialCollectionCard key={col.id} collection={col} />
            ))}
          </div>
        </PageContainer>
      </SectionContainer>

      <PageCta
        eyebrow="Across Media"
        title="Step from the page into playable worlds"
        description="Explore visual novels, narrative RPGs, and story-driven games inspired by anime and fiction."
        primaryLabel="Explore Games"
        primaryHref="/games"
        secondaryLabel="Explore Anime"
        secondaryHref="/anime"
      />
    </>
  );
}
