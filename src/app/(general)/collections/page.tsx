import type { Metadata } from "next";
import { CollectionsGallery } from "@/components/discovery/collections-gallery";
import { PreviewNoticeBanner } from "@/components/discovery/discovery-cards";
import { PageCta } from "@/components/discovery/page-cta";
import { PageHero } from "@/components/discovery/page-hero";
import { PageContainer, SectionContainer } from "@/components/layout/containers";
import { loadDirectoryCollections } from "@/server/catalog/data-source";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Curated Collections",
  description:
    "Explore thoughtfully planned OtakuAtlas editorial collection concepts spanning anime, manhwa, novels, gaming universes, and fan communities.",
  openGraph: {
    title: "Curated Collections | OtakuAtlas",
    description:
      "Explore thoughtfully planned OtakuAtlas editorial collection concepts spanning anime, manhwa, novels, gaming universes, and fan communities.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Curated Collections | OtakuAtlas",
    description:
      "Explore thoughtfully planned OtakuAtlas editorial collection concepts spanning anime, manhwa, novels, gaming universes, and fan communities.",
  },
};

export default async function CollectionsPage() {
  const { data: collections, source } = await loadDirectoryCollections();

  return (
    <>
      <PageHero
        variant="cosmos"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Explore", href: "/explore" },
          { label: "Collections" },
        ]}
        eyebrow="Editorial Gallery · 8 Concepts"
        eyebrowVariant="gold"
        title={
          <>
            Worlds Worth{" "}
            <span className="oa-text-gradient-brand">Exploring.</span>
          </>
        }
        description="Explore thoughtfully curated collections from across the entertainment universe."
        imageSrc="/images/collections-constellation.svg"
        imageAlt="Connected constellation nodes spanning the OtakuAtlas discovery universe"
      />

      <SectionContainer>
        <PageContainer className="space-y-8">
          <PreviewNoticeBanner
            message={
              source === "database"
                ? "Collections are loaded from PostgreSQL. Concept records marked with isFixture remain editorial previews until verified."
                : "These eight collections are editorial concepts prepared for a future collections backend. Entry counts and author attributions are intentionally omitted until grounded in real data."
            }
          />
          <h2 className="sr-only">Collection Concepts</h2>
          <CollectionsGallery collections={collections} />
        </PageContainer>
      </SectionContainer>

      <PageCta
        eyebrow="Personalize Later"
        title="Want to keep favourites close?"
        description="Try the temporary browser-local bookmark preview now, or explore more realms across the directory."
        primaryLabel="Open Bookmarks Preview"
        primaryHref="/bookmarks"
        secondaryLabel="Explore Directory"
        secondaryHref="/explore"
      />
    </>
  );
}
