import { getDb } from "@/db";
import { sanitizeDbError } from "@/db/errors";
import { listAdminCollectionsWithItems } from "@/db/queries/admin";
import { requireAdminPageSession } from "@/lib/auth/admin-access";
import { AdminAccessGate } from "@/components/admin/admin-access-gate";
import { CollectionsManager } from "@/components/admin/collections-manager";
import { ErrorState } from "@/components/ui/feedback";

export const dynamic = "force-dynamic";

export default async function AdminCollectionsPage() {
  const gate = await requireAdminPageSession("/admin/collections", "catalog:manage");
  if (gate.state === "unconfigured") return <AdminAccessGate mode="unconfigured" />;
  if (gate.state === "forbidden") return <AdminAccessGate mode="forbidden" role={gate.session.user.role} />;

  let bundle;
  try {
    bundle = await listAdminCollectionsWithItems(getDb());
  } catch (error) {
    const safe = sanitizeDbError(error);
    return (
      <ErrorState
        title="Unable to load collections"
        description={`PostgreSQL query failed (${safe.code}).`}
      />
    );
  }

  return (
    <CollectionsManager
      collections={bundle.collections}
      catalogOptions={bundle.catalogOptions}
    />
  );
}
