import { getDb } from "@/db";
import { listAdminTaxonomyBundle } from "@/db/queries/admin";
import { requireAdminPageSession } from "@/lib/auth/admin-access";
import { AdminAccessGate } from "@/components/admin/admin-access-gate";
import { CatalogForm } from "@/components/admin/catalog-form";
import { ErrorState } from "@/components/ui/feedback";
import { sanitizeDbError } from "@/db/errors";

export const dynamic = "force-dynamic";

export default async function AdminNewCatalogItemPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const gate = await requireAdminPageSession("/admin/catalog/new", "catalog:manage");
  if (gate.state === "unconfigured") return <AdminAccessGate mode="unconfigured" />;
  if (gate.state === "forbidden") return <AdminAccessGate mode="forbidden" role={gate.session.user.role} />;

  const params = await searchParams;
  const allowed = new Set(["ANIME", "MANGA", "NOVEL", "GAME"]);
  const contentType =
    params.type && allowed.has(params.type.toUpperCase())
      ? (params.type.toUpperCase() as "ANIME" | "MANGA" | "NOVEL" | "GAME")
      : "ANIME";

  let taxonomy;
  try {
    taxonomy = await listAdminTaxonomyBundle(getDb());
  } catch (error) {
    const safe = sanitizeDbError(error);
    return (
      <ErrorState
        title="Unable to load taxonomy options"
        description={`PostgreSQL query failed (${safe.code}).`}
      />
    );
  }

  return (
    <CatalogForm
      mode="create"
      initialData={{
        title: "",
        slug: "",
        alternativeTitles: [],
        shortDescription: "",
        description: "",
        contentType,
        status: "DRAFT",
        pricingModel: contentType === "GAME" ? "FREE_TO_PLAY" : "FREE",
        registrationRequired: "OPTIONAL",
        playMode: null,
        verificationStatus: "PENDING",
        monogram: "OA",
        accent: "cyan",
        subcategory: "",
        supportedLanguages: [],
        features: [],
        limitations: [],
        coverImageUrl: null,
        bannerImageUrl: null,
        primaryExternalUrl: null,
        officialWebsiteUrl: null,
        releaseDate: null,
        publicationDate: null,
        categoryIds: [],
        tagIds: [],
        genreIds: [],
        platformIds: [],
      }}
      categories={taxonomy.categories.map((c) => ({ id: c.id, name: c.name }))}
      tags={taxonomy.tags.map((t) => ({ id: t.id, name: t.name }))}
      genres={taxonomy.genres.map((g) => ({ id: g.id, name: g.name }))}
      platforms={taxonomy.platforms.map((p) => ({ id: p.id, name: p.name }))}
    />
  );
}
