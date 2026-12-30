import type { Metadata } from "next";
import { CategoriesDirectory } from "@/components/discovery/categories-directory";
import { PreviewNoticeBanner } from "@/components/discovery/discovery-cards";
import { PageCta } from "@/components/discovery/page-cta";
import { PageHero } from "@/components/discovery/page-hero";
import { PageContainer, SectionContainer } from "@/components/layout/containers";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { loadStrictDirectoryCategories } from "@/server/search/search-service";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Explore by Category",
  description:
    "Browse General (SFW) OtakuAtlas categories spanning anime, manga, manhwa, manhua, novels, games, communities, and tools.",
  openGraph: {
    title: "Explore by Category | OtakuAtlas",
    description:
      "Browse General (SFW) OtakuAtlas categories spanning anime, manga, manhwa, manhua, novels, games, communities, and tools.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Explore by Category | OtakuAtlas",
    description:
      "Browse General (SFW) OtakuAtlas categories spanning anime, manga, manhwa, manhua, novels, games, communities, and tools.",
  },
};

export default async function CategoriesPage() {
  const result = await loadStrictDirectoryCategories();

  return (
    <>
      <PageHero
        variant="cosmos"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Explore", href: "/explore" },
          { label: "Categories" },
        ]}
        eyebrow="Complete Taxonomy"
        eyebrowVariant="mint"
        title={
          <>
            Explore by{" "}
            <span className="oa-text-gradient-brand">Category.</span>
          </>
        }
        description="Find exactly what interests you across the entertainment universe."
        imageSrc="/images/collections-constellation.svg"
        imageAlt="Luminous constellation network illustrating connected entertainment categories"
      />

      <SectionContainer>
        <PageContainer className="space-y-6">
          {result.source === "preview" && (
            <PreviewNoticeBanner message="DATABASE_URL is not configured — displaying all 22 General taxonomy categories backed by the verified OtakuAtlas directory dataset." />
          )}

          {result.source === "error" ? (
            <ErrorState
              title="Categories temporarily unavailable"
              description={result.error ?? "Unable to load categories right now."}
            />
          ) : result.categories.length === 0 ? (
            <EmptyState
              title="No active categories yet"
              description="The live database is connected, and no active categories have been published yet."
            />
          ) : (
            <CategoriesDirectory categories={result.categories} />
          )}
        </PageContainer>
      </SectionContainer>

      <PageCta
        eyebrow="Expand The Atlas"
        title="Missing a category or official destination?"
        description="Preview the submission form to inspect the details needed for General (SFW) directory suggestions."
        primaryLabel="Suggest a Destination"
        primaryHref="/submit"
        secondaryLabel="Back to Explore"
        secondaryHref="/explore"
      />
    </>
  );
}
