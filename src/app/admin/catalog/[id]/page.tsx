import { notFound } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import { sanitizeDbError } from "@/db/errors";
import { getAdminCatalogItemById, listAdminTaxonomyBundle } from "@/db/queries/admin";
import { requireAdminPageSession } from "@/lib/auth/admin-access";
import { AdminAccessGate } from "@/components/admin/admin-access-gate";
import { CatalogForm } from "@/components/admin/catalog-form";
import { ErrorState } from "@/components/ui/feedback";

export const dynamic = "force-dynamic";

export default async function AdminEditCatalogItemPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const gate = await requireAdminPageSession("/admin/catalog", "catalog:manage");
  if (gate.state === "unconfigured") return <AdminAccessGate mode="unconfigured" />;
  if (gate.state === "forbidden") return <AdminAccessGate mode="forbidden" role={gate.session.user.role} />;

  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) {
    notFound();
  }

  let item;
  let taxonomy;
  try {
    const db = getDb();
    [item, taxonomy] = await Promise.all([
      getAdminCatalogItemById(db, id),
      listAdminTaxonomyBundle(db),
    ]);
  } catch (error) {
    const safe = sanitizeDbError(error);
    return (
      <ErrorState
        title="Unable to load catalog entry"
        description={`PostgreSQL query failed (${safe.code}).`}
      />
    );
  }

  if (!item) {
    notFound();
  }

  const accent = (["indigo", "violet", "cyan", "mint", "gold"].includes(item.accent)
    ? item.accent
    : "cyan") as "indigo" | "violet" | "cyan" | "mint" | "gold";

  return (
    <CatalogForm
      mode="edit"
      initialData={{
        id: item.id,
        title: item.title,
        slug: item.slug,
        alternativeTitles: item.alternativeTitles,
        shortDescription: item.shortDescription,
        description: item.description,
        contentType: item.contentType,
        status: item.status,
        pricingModel: item.pricingModel,
        registrationRequired: item.registrationRequired,
        playMode: item.playMode,
        verificationStatus: item.verificationStatus,
        monogram: item.monogram,
        accent,
        subcategory: item.subcategory,
        supportedLanguages: item.supportedLanguages,
        features: item.features,
        limitations: item.limitations,
        coverImageUrl: item.coverImageUrl,
        bannerImageUrl: item.bannerImageUrl,
        primaryExternalUrl: item.primaryExternalUrl,
        officialWebsiteUrl: item.officialWebsiteUrl,
        releaseDate: item.releaseDate,
        publicationDate: item.publicationDate,
        categoryIds: item.categoryIds,
        tagIds: item.tagIds,
        genreIds: item.genreIds,
        platformIds: item.platformIds,
      }}
      categories={taxonomy.categories.map((c) => ({ id: c.id, name: c.name }))}
      tags={taxonomy.tags.map((t) => ({ id: t.id, name: t.name }))}
      genres={taxonomy.genres.map((g) => ({ id: g.id, name: g.name }))}
      platforms={taxonomy.platforms.map((p) => ({ id: p.id, name: p.name }))}
    />
  );
}
