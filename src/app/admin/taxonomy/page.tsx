import { getDb } from "@/db";
import { sanitizeDbError } from "@/db/errors";
import { listAdminTaxonomyBundle } from "@/db/queries/admin";
import { requireAdminPageSession } from "@/lib/auth/admin-access";
import { AdminAccessGate } from "@/components/admin/admin-access-gate";
import { TaxonomyManager } from "@/components/admin/taxonomy-manager";
import { ErrorState } from "@/components/ui/feedback";

export const dynamic = "force-dynamic";

export default async function AdminTaxonomyPage() {
  const gate = await requireAdminPageSession("/admin/taxonomy", "catalog:manage");
  if (gate.state === "unconfigured") return <AdminAccessGate mode="unconfigured" />;
  if (gate.state === "forbidden") return <AdminAccessGate mode="forbidden" role={gate.session.user.role} />;

  let bundle;
  try {
    bundle = await listAdminTaxonomyBundle(getDb());
  } catch (error) {
    const safe = sanitizeDbError(error);
    return (
      <ErrorState
        title="Unable to load taxonomy data"
        description={`PostgreSQL query failed (${safe.code}).`}
      />
    );
  }

  return (
    <TaxonomyManager
      categories={bundle.categories}
      tags={bundle.tags}
      genres={bundle.genres}
      platforms={bundle.platforms}
    />
  );
}
