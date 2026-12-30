import type { Metadata } from "next";
import { ArrowRight, BookOpen } from "lucide-react";
import Link from "next/link";
import {
  DirectoryListingCard,
  EditorialCollectionCard,
  FeaturedDirectoryCard,
  PreviewNoticeBanner,
} from "@/components/discovery/discovery-cards";
import { UrlCatalogBrowser } from "@/components/discovery/url-catalog-browser";
import {
  MangaFormatTabs,
  type MangaFormatTabData,
} from "@/components/discovery/manga-format-tabs";
import { PageCta } from "@/components/discovery/page-cta";
import { PageHero } from "@/components/discovery/page-hero";
import { PageContainer, SectionContainer } from "@/components/layout/containers";
import { SectionHeading } from "@/components/ui/surface";
import { DIRECTORY_COLLECTIONS, getListingsByRealm } from "@/lib/data/directory";
import { parseSearchParams } from "@/lib/search/params";
import { executeCatalogSearch } from "@/server/search/search-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Manga, Manhwa & Manhua",
  description:
    "Explore official manga, manhwa, manhua, digital comics, graphic novel platforms, and safe reading communities on OtakuAtlas.",
  openGraph: {
    title: "Manga, Manhwa & Manhua | OtakuAtlas",
    description:
      "Explore official manga, manhwa, manhua, digital comics, graphic novel platforms, and safe reading communities on OtakuAtlas.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Manga, Manhwa & Manhua | OtakuAtlas",
    description:
      "Explore official manga, manhwa, manhua, digital comics, graphic novel platforms, and safe reading communities on OtakuAtlas.",
  },
};

export default async function MangaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const parsed = parseSearchParams(await searchParams, {
    type: "MANGA",
    pageSize: 9,
  });
  const searchResult = await executeCatalogSearch(parsed);

  const mangaItems = getListingsByRealm("manga");
  const featured = ["manga-plus", "webtoon"]
    .map((s) => mangaItems.find((i) => i.slug === s))
    .filter((i): i is NonNullable<typeof i> => i !== undefined);
  const communities = mangaItems
    .filter((i) => i.categories?.includes("manga-communities"))
    .slice(0, 3);
  const relatedCollections = DIRECTORY_COLLECTIONS.filter(
    (c) => c.realm === "manga" || c.focusTags.includes("Manga") || c.focusTags.includes("Manhwa"),
  );

  const formatDefs = [
    {
      id: "Manga",
      label: "Manga",
      categorySlug: "manga-platforms",
      note: "Official Japanese publisher readers, simulpub apps, and volume stores.",
      href: "/manga?category=manga-platforms",
    },
    {
      id: "Manhwa",
      label: "Manhwa",
      categorySlug: "manhwa-platforms",
      note: "Licensed Korean full-color vertical-scroll webtoon platforms.",
      href: "/manga?category=manhwa-platforms",
    },
    {
      id: "Manhua",
      label: "Manhua",
      categorySlug: "manhua-platforms",
      note: "Official Chinese comic portals and licensed global manhua readers.",
      href: "/manga?category=manhua-platforms",
    },
    {
      id: "Digital Comics",
      label: "Digital Comics",
      subcategory: "Digital Comics",
      note: "Multi-publisher digital comic storefronts and anthology libraries.",
      href: "/manga?q=digital+comics",
    },
    {
      id: "Graphic Novels",
      label: "Graphic Novels",
      subcategory: "Graphic Novels",
      note: "Long-form illustrated editions suited for e-readers, tablets, and print.",
      href: "/manga?q=graphic+novels",
    },
  ] as const;

  const formatTabs: MangaFormatTabData[] = formatDefs.map((fmt) => {
    const matches = mangaItems.filter((item) => {
      if ("categorySlug" in fmt) {
        return (
          item.categories?.includes(fmt.categorySlug) ||
          item.subcategory === fmt.id
        );
      }
      return item.subcategory === fmt.subcategory;
    });
    return {
      id: fmt.id,
      label: fmt.label,
      note: fmt.note,
      href: fmt.href,
      totalCount: matches.length,
      items: matches.slice(0, 6),
    };
  });

  return (
    <>
      <PageHero
        variant="editorial"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Explore", href: "/explore" },
          { label: "Manga" },
        ]}
        eyebrow="Editorial Reading Realm"
        eyebrowVariant="violet"
        title={
          <>
            Discover Stories{" "}
            <span className="oa-text-gradient-brand">Beyond the Page.</span>
          </>
        }
        description="Explore manga, manhwa, manhua and the platforms where readers discover their next stories."
        imageSrc="/images/discovery-manga.svg"
        imageAlt="Stylized crescent pavilion framed by cosmic violet ink energy lines"
        actions={
          <>
            <Link
              href="#formats"
              className="inline-flex h-11 min-h-[44px] items-center gap-2 rounded-lg bg-brand-primary px-5 text-sm font-medium text-text-on-brand shadow-glow-violet transition hover:bg-brand-primary-hover"
            >
              Browse by Format
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/novels"
              className="oa-glass inline-flex h-11 min-h-[44px] items-center rounded-lg border border-border-strong px-5 text-sm font-medium text-text-primary hover:border-brand-secondary/60 hover:text-brand-secondary"
            >
              Light & Web Novels
            </Link>
          </>
        }
      />

      {/* Featured Reading Platforms */}
      <SectionContainer>
        <PageContainer className="space-y-7">
          <SectionHeading
            eyebrow="Editorial Picks"
            title="Featured Reading Platforms"
            description="Official serialized manga readers and global vertical-scroll webtoon platforms."
          />
          <PreviewNoticeBanner message="OtakuAtlas never hosts copyrighted chapters, scanlations, or scraped content. All published entries link strictly to official publishers, licensed distributors, and legitimate communities." />
          <div className="grid gap-5 md:grid-cols-2">
            {featured.map((item) => (
              <FeaturedDirectoryCard key={item.id} item={item} />
            ))}
          </div>
        </PageContainer>
      </SectionContainer>

      {/* Meaningful Format Distinctions */}
      <SectionContainer id="formats" className="scroll-mt-20 border-y border-border-subtle bg-bg-secondary/50">
        <PageContainer className="space-y-7">
          <SectionHeading
            eyebrow="Five Reading Formats"
            title="Manga, Manhwa, Manhua & Digital Comics"
            description="Switch across formats to inspect how official catalogs and reader apps differ."
          />
          <MangaFormatTabs tabs={formatTabs} />
        </PageContainer>
      </SectionContainer>

      {/* Full Filterable Reading Directory */}
      <SectionContainer>
        <PageContainer className="space-y-8">
          <SectionHeading
            eyebrow="Compare Options"
            title="Filter Reading Destinations"
            description="Filter official manga, manhwa, manhua, digital comics, and publisher portals by category, language, region, platform, and pricing."
          />
          <UrlCatalogBrowser
            basePath="/manga"
            lockedType="MANGA"
            result={searchResult}
            searchPlaceholder="Search manga, manhwa, manhua, or graphic novels..."
            showDateFilter
          />
        </PageContainer>
      </SectionContainer>

      {/* Reading Communities & Tools */}
      <SectionContainer id="communities" className="scroll-mt-20 border-t border-border-subtle bg-bg-secondary/45">
        <PageContainer className="space-y-8">
          <SectionHeading
            eyebrow="Readers Together"
            title="Reading Communities & Discovery Tools"
            description="Progress trackers, reading challenges, and SFW chapter-discussion spaces."
          />
          <div className="grid gap-5 md:grid-cols-2">
            {communities.map((item) => (
              <DirectoryListingCard key={item.id} item={item} />
            ))}
            <div className="flex flex-col justify-between rounded-xl border border-border-strong/60 bg-surface-card p-6">
              <BookOpen className="h-6 w-6 text-brand-secondary" aria-hidden="true" />
              <div className="mt-4 space-y-1.5">
                <h3 className="font-display text-base font-semibold text-text-primary">
                  Respecting Creators & Publishers
                </h3>
                <p className="text-sm leading-relaxed text-text-secondary">
                  Verified links lead exclusively to authorized digital
                  publishers, official apps, and legitimate bookstores.
                </p>
              </div>
              <Link
                href="/about"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand-secondary hover:underline"
              >
                Read Our Principles
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </PageContainer>
      </SectionContainer>

      {/* Related Collections */}
      <SectionContainer className="border-t border-border-subtle">
        <PageContainer className="space-y-8">
          <SectionHeading
            eyebrow="Curated Guides"
            title="Related Collections"
            description="Curated reading guides pairing vertical-scroll webtoons, manga, and digital shelves."
          />
          <div className="grid gap-5 md:grid-cols-2">
            {relatedCollections.map((col) => (
              <EditorialCollectionCard key={col.id} collection={col} />
            ))}
          </div>
        </PageContainer>
      </SectionContainer>

      <PageCta
        eyebrow="Keep Reading"
        title="Ready for serialized stories in prose?"
        description="Explore official light novel imprints, web fiction portals, and reading tools."
        primaryLabel="Explore Novels"
        primaryHref="/novels"
        secondaryLabel="View All Categories"
        secondaryHref="/categories"
      />
    </>
  );
}
