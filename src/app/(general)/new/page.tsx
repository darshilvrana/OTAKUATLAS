import type { Metadata } from "next";
import { ArrowRight, Clock, RefreshCw, Sparkles } from "lucide-react";
import Link from "next/link";
import {
  DiscoveryCategoryTile,
  EditorialCollectionCard,
  NewDirectoryCard,
  PreviewNoticeBanner,
} from "@/components/discovery/discovery-cards";
import { PageCta } from "@/components/discovery/page-cta";
import { PageHero } from "@/components/discovery/page-hero";
import { PageContainer, SectionContainer } from "@/components/layout/containers";
import { Badge, EmptyState, ErrorState } from "@/components/ui/feedback";
import { SectionHeading } from "@/components/ui/surface";
import { loadNewPageData } from "@/server/search/search-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "New Discoveries",
  description:
    "Browse newly added and recently updated General destinations on OtakuAtlas using genuine database timestamps.",
  openGraph: {
    title: "New Discoveries | OtakuAtlas",
    description:
      "Browse newly added and recently updated General destinations on OtakuAtlas using genuine database timestamps.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "New Discoveries | OtakuAtlas",
    description:
      "Browse newly added and recently updated General destinations on OtakuAtlas using genuine database timestamps.",
  },
};

export default async function NewDiscoveriesPage() {
  const data = await loadNewPageData();

  return (
    <>
      <PageHero
        variant="aurora"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Explore", href: "/explore" },
          { label: "New" },
        ]}
        eyebrow="Fresh Feed"
        eyebrowVariant="mint"
        title={
          <>
            Discover{" "}
            <span className="oa-text-gradient-brand">What&apos;s New.</span>
          </>
        }
        description="Find newly added destinations and recently updated catalog entries."
        imageSrc="/images/collections-constellation.svg"
        imageAlt="Starlight constellation marking fresh discovery slots"
      />

      <SectionContainer>
        <PageContainer className="space-y-8">
          {data.source === "preview" && (
            <PreviewNoticeBanner message="DATABASE_URL is not configured — showing recently checked real destinations with real verification dates. Database creation/update timestamps remain unset until Neon PostgreSQL connects." />
          )}

          {data.source === "error" ? (
            <ErrorState
              title="New discoveries temporarily unavailable"
              description={data.error ?? "Unable to load recent entries right now."}
            />
          ) : (
            <div className="space-y-6">
              <SectionHeading
                eyebrow={data.source === "database" ? "Genuine Timestamps" : "Timeline Slots"}
                title="Recently Added"
                description="Published entries ordered by creation timestamp."
                action={
                  <Badge variant="mint" icon={<Clock className="h-3 w-3" />}>
                    {data.source === "database" ? "Live created_at" : "Dates Pending DB"}
                  </Badge>
                }
              />
              {data.recentlyAdded.length === 0 ? (
                <EmptyState
                  title="No published entries yet"
                  description="The live database is connected, and no published entries have been added yet."
                />
              ) : (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {data.recentlyAdded.map((item) => (
                    <NewDirectoryCard key={item.id} item={item} timestampMode="created" />
                  ))}
                </div>
              )}
            </div>
          )}
        </PageContainer>
      </SectionContainer>

      {data.categories.length > 0 && (
        <SectionContainer className="border-y border-border-subtle bg-bg-secondary/50">
          <PageContainer className="space-y-8">
            <SectionHeading
              eyebrow="Taxonomy"
              title="Category Highlights"
              description="Active General (SFW) community, illustration, tracking, and discovery categories."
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

      {data.source !== "error" && (
        <SectionContainer>
          <PageContainer className="space-y-8">
            <SectionHeading
              eyebrow="Maintenance Feed"
              title="Recently Updated Entries"
              description="Published entries ordered by latest metadata or link revision timestamp."
              action={
                <Badge variant="cyan" icon={<RefreshCw className="h-3 w-3" />}>
                  {data.source === "database" ? "Live updated_at" : "Update Log Ready"}
                </Badge>
              }
            />
            {data.recentlyUpdated.length === 0 ? (
              <EmptyState
                title="No updated entries yet"
                description="Published updates will appear here automatically once catalog entries exist."
              />
            ) : (
              <div className="grid gap-5 md:grid-cols-2">
                {data.recentlyUpdated.map((item) => (
                  <NewDirectoryCard key={item.id} item={item} timestampMode="updated" />
                ))}
              </div>
            )}
          </PageContainer>
        </SectionContainer>
      )}

      {data.collections.length > 0 && (
        <SectionContainer className="border-t border-border-subtle bg-bg-secondary/45">
          <PageContainer className="space-y-8">
            <SectionHeading
              eyebrow="Collections"
              title="Collection Highlights"
              description="Editorial collections across entertainment realms."
              action={
                <Badge variant="gold" icon={<Sparkles className="h-3 w-3" />}>
                  {data.source === "database" ? "Published" : "Concepts"}
                </Badge>
              }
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
        eyebrow="Spot Something New?"
        title="Suggest an official platform to review"
        description="Inspect the submission preview form and guidelines for legitimate General-edition destinations."
        primaryLabel="Open Submission Form"
        primaryHref="/submit"
        secondaryLabel="Browse Trending"
        secondaryHref="/trending"
      />
    </>
  );
}
