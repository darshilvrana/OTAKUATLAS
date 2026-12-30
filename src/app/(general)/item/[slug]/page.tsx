import { ArrowUpRight, MonitorSmartphone } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ItemReviewsPanel } from "@/components/community/item-reviews-panel";
import { PreviewNoticeBanner } from "@/components/discovery/discovery-cards";
import { PageHero } from "@/components/discovery/page-hero";
import { PageContainer, SectionContainer } from "@/components/layout/containers";
import { Badge } from "@/components/ui/feedback";
import { Card, SectionHeading } from "@/components/ui/surface";
import { getDb } from "@/db";
import { getPublishedCatalogItemBySlug } from "@/db/queries/catalog";
import { loadItemReviewsBundle } from "@/db/queries/community";
import { getCurrentUser } from "@/lib/auth/session";
import { isDatabaseConfigured } from "@/lib/config/env";
import { DIRECTORY_LISTINGS } from "@/lib/data/directory";
import { getSafeExternalHref } from "@/lib/security/url";
import { getSimilarRecommendationsForItem } from "@/server/recommendations/recommendation-service";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: slug.replace(/-/g, " "),
    description: "Catalog destination details, approved community reviews, and related discoveries on OtakuAtlas.",
  };
}

export default async function CatalogItemDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const dbConfigured = isDatabaseConfigured();
  const viewer = await getCurrentUser();

  if (!dbConfigured) {
    const preview = DIRECTORY_LISTINGS.find((i) => i.slug === slug);
    if (!preview) notFound();

    const similar = await getSimilarRecommendationsForItem(preview.id, { limit: 3 });
    const safeHref = preview.officialUrl
      ? getSafeExternalHref(preview.officialUrl)
      : null;

    const realmHref =
      preview.realm === "anime" ||
      preview.realm === "manga" ||
      preview.realm === "novels" ||
      preview.realm === "games"
        ? `/${preview.realm}`
        : "/explore";

    return (
      <>
        <PageHero
          variant="editorial"
          breadcrumbs={[
            { label: "Home", href: "/" },
            { label: preview.realm, href: realmHref },
            { label: preview.name },
          ]}
          eyebrow={preview.serviceType ?? preview.subcategory}
          title={preview.name}
          description={preview.description}
          actions={
            safeHref ? (
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-primary px-5 text-sm font-medium text-text-on-brand hover:bg-brand-primary-hover"
              >
                Visit Official Website
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            ) : undefined
          }
        />

        <SectionContainer>
          <PageContainer className="space-y-10">
            {preview.isRealDirectory ? (
              <PreviewNoticeBanner message="Verified destination loaded from the canonical OtakuAtlas directory dataset (local JSON mode prior to Neon PostgreSQL connection). User reviews, ratings, and reports require PostgreSQL." />
            ) : (
              <PreviewNoticeBanner message="DATABASE_URL is not configured — showing an illustrative preview slot. Reviews, ratings, and reports require PostgreSQL." />
            )}

            <Card className="space-y-5 p-6">
              <div className="flex flex-wrap gap-2">
                {preview.isRealDirectory ? (
                  <Badge
                    variant={
                      preview.verificationStatus === "verified" ? "mint" : "warning"
                    }
                  >
                    {preview.verificationStatus === "verified"
                      ? "Live Verified"
                      : "Manual Verification Required"}
                  </Badge>
                ) : (
                  <Badge variant="neutral">Illustrative Preview</Badge>
                )}
                <Badge variant="cyan">{preview.pricingModel}</Badge>
                <Badge variant="violet">
                  Account: {preview.registrationRequired}
                </Badge>
                {preview.rightsStatus && (
                  <Badge variant="brand">
                    {preview.rightsStatus.replace(/_/g, " ")}
                  </Badge>
                )}
                {preview.sfwStatus && (
                  <Badge variant="mint">
                    {preview.sfwStatus.replace(/_/g, " ")}
                  </Badge>
                )}
              </div>

              {preview.fullDescription && (
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-text-secondary">
                  {preview.fullDescription}
                </p>
              )}

              <dl className="grid gap-4 border-t border-border-subtle pt-4 text-xs sm:grid-cols-2 lg:grid-cols-3">
                {preview.normalizedDomain && (
                  <div>
                    <dt className="text-text-muted">Canonical Domain</dt>
                    <dd className="mt-0.5 font-mono font-medium text-text-primary">
                      {preview.normalizedDomain}
                    </dd>
                  </div>
                )}
                {preview.lastCheckedAt && (
                  <div>
                    <dt className="text-text-muted">Last Verified</dt>
                    <dd className="mt-0.5 font-mono font-medium text-text-primary">
                      {preview.lastCheckedAt}
                    </dd>
                  </div>
                )}
                {preview.supportedRegions && preview.supportedRegions.length > 0 && (
                  <div>
                    <dt className="text-text-muted">Supported Regions</dt>
                    <dd className="mt-0.5 font-medium text-text-primary">
                      {preview.supportedRegions.join(", ")}
                    </dd>
                  </div>
                )}
                {preview.supportedLanguages.length > 0 && (
                  <div>
                    <dt className="text-text-muted">Languages</dt>
                    <dd className="mt-0.5 font-medium text-text-primary">
                      {preview.supportedLanguages.join(", ")}
                    </dd>
                  </div>
                )}
                {preview.pricingNote && (
                  <div className="sm:col-span-2">
                    <dt className="text-text-muted">Pricing Note</dt>
                    <dd className="mt-0.5 font-medium text-text-primary">
                      {preview.pricingNote}
                    </dd>
                  </div>
                )}
              </dl>

              <div className="flex flex-wrap items-center gap-2 border-t border-border-subtle pt-4 text-xs text-text-secondary">
                <MonitorSmartphone
                  className="h-4 w-4 text-text-muted"
                  aria-hidden="true"
                />
                {preview.supportedPlatforms.map((p) => (
                  <span
                    key={p}
                    className="rounded border border-border-subtle bg-bg-secondary px-2 py-0.5 font-mono"
                  >
                    {p}
                  </span>
                ))}
                {(preview.categories ?? []).map((catSlug) => (
                  <Link
                    key={catSlug}
                    href={`/explore?category=${encodeURIComponent(catSlug)}#results`}
                    className="rounded-full border border-accent-cyan/30 bg-accent-cyan-soft px-2.5 py-0.5 font-mono text-[10px] text-accent-cyan hover:underline"
                  >
                    {catSlug}
                  </Link>
                ))}
              </div>

              {preview.limitations.length > 0 && (
                <div className="border-t border-border-subtle pt-4 text-xs">
                  <p className="font-semibold text-text-primary">
                    Verification & Scope Notes
                  </p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-text-secondary">
                    {preview.limitations.map((lim) => (
                      <li key={lim}>{lim}</li>
                    ))}
                    {preview.verificationNote && (
                      <li>{preview.verificationNote}</li>
                    )}
                  </ul>
                </div>
              )}

              {preview.evidenceUrls && preview.evidenceUrls.length > 0 && (
                <div className="border-t border-border-subtle pt-4 text-xs">
                  <p className="font-semibold text-text-primary">
                    Source Evidence
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-3">
                    {preview.evidenceUrls.map((ev) => {
                      const evHref = getSafeExternalHref(ev);
                      if (!evHref) return null;
                      return (
                        <a
                          key={ev}
                          href={evHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-[11px] text-accent-cyan hover:underline"
                        >
                          {evHref}
                          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}
            </Card>

            <ItemReviewsPanel
              catalogItemId={preview.id}
              catalogTitle={preview.name}
              isLiveDatabase={false}
              isAuthenticated={Boolean(viewer)}
              aggregate={{
                approvedReviewCount: 0,
                ratedReviewCount: 0,
                averageRating: null,
              }}
              reviews={[]}
              myReview={null}
            />

            {similar.items.length > 0 && (
              <div className="space-y-5">
                <SectionHeading
                  eyebrow="Metadata Match"
                  title="Similar Worlds"
                  description="Deterministic suggestions sharing categories, tags, or platforms."
                />
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {similar.items.map((rec) => (
                    <Card key={rec.item.id} className="flex flex-col gap-2 p-5">
                      <p className="font-mono text-[10px] text-text-muted uppercase">
                        {rec.item.subcategory}
                      </p>
                      <h3 className="font-semibold text-text-primary">
                        {rec.item.title}
                      </h3>
                      <p className="flex-1 text-xs text-text-secondary">
                        {rec.primaryReason}
                      </p>
                      <Link
                        href={`/item/${rec.item.slug}`}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-accent-cyan hover:underline"
                      >
                        View details
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </PageContainer>
        </SectionContainer>
      </>
    );
  }

  const db = getDb();
  const item = await getPublishedCatalogItemBySlug(db, slug);
  if (!item) notFound();

  const [bundle, similar] = await Promise.all([
    loadItemReviewsBundle(db, item.id, viewer?.id ?? null),
    getSimilarRecommendationsForItem(item.id, { limit: 3 }),
  ]);

  const safeHref = item.officialWebsiteUrl
    ? getSafeExternalHref(item.officialWebsiteUrl)
    : item.primaryExternalUrl
      ? getSafeExternalHref(item.primaryExternalUrl)
      : null;

  return (
    <>
      <PageHero
        variant="editorial"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: item.contentType, href: `/${item.contentType.toLowerCase() === "novel" ? "novels" : item.contentType.toLowerCase() === "game" ? "games" : item.contentType.toLowerCase()}` },
          { label: item.title },
        ]}
        eyebrow={item.subcategory}
        title={item.title}
        description={item.shortDescription}
        actions={
          safeHref ? (
            <a
              href={safeHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-primary px-5 text-sm font-medium text-text-on-brand hover:bg-brand-primary-hover"
            >
              Visit Official Website
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          ) : undefined
        }
      />

      <SectionContainer>
        <PageContainer className="space-y-10">
          <Card className="space-y-4 p-6">
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-text-secondary">
              {item.description}
            </p>
            <div className="flex flex-wrap gap-2 border-t border-border-subtle pt-4">
              {item.categories.map((c) => (
                <Badge key={c.id} variant="cyan">
                  {c.name}
                </Badge>
              ))}
              {item.genres.map((g) => (
                <Badge key={g.id} variant="violet">
                  {g.name}
                </Badge>
              ))}
              {item.platforms.map((p) => (
                <Badge key={p.id} variant="neutral">
                  {p.name}
                </Badge>
              ))}
            </div>
          </Card>

          <ItemReviewsPanel
            catalogItemId={item.id}
            catalogTitle={item.title}
            isLiveDatabase
            isAuthenticated={Boolean(viewer)}
            aggregate={bundle.aggregate}
            reviews={bundle.reviews.map((r) => ({
              ...r,
              createdAtIso: r.createdAt.toISOString(),
              updatedAtIso: r.updatedAt.toISOString(),
            }))}
            myReview={bundle.myReview}
          />

          {similar.items.length > 0 && (
            <div className="space-y-5">
              <SectionHeading
                eyebrow="Related Metadata"
                title="Similar Worlds"
                description="Deterministic recommendations sharing verified genres, categories, tags, or editorial links."
              />
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {similar.items.map((rec) => (
                  <Card key={rec.item.id} className="flex flex-col gap-2 p-5">
                    <p className="font-mono text-[10px] text-text-muted uppercase">
                      {rec.item.subcategory}
                    </p>
                    <h3 className="font-semibold text-text-primary">{rec.item.title}</h3>
                    <p className="flex-1 text-xs text-text-secondary">{rec.primaryReason}</p>
                    <Link
                      href={`/item/${rec.item.slug}`}
                      className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-accent-cyan hover:underline"
                    >
                      View details
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </PageContainer>
      </SectionContainer>
    </>
  );
}
