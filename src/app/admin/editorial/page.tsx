import { getDb } from "@/db";
import { sanitizeDbError } from "@/db/errors";
import { listAdminEditorialBundle } from "@/db/queries/admin";
import { requireAdminPageSession } from "@/lib/auth/admin-access";
import { AdminAccessGate } from "@/components/admin/admin-access-gate";
import { EditorialManager } from "@/components/admin/editorial-manager";
import { ErrorState } from "@/components/ui/feedback";

export const dynamic = "force-dynamic";

export default async function AdminEditorialPage() {
  const gate = await requireAdminPageSession("/admin/editorial", "catalog:manage");
  if (gate.state === "unconfigured") return <AdminAccessGate mode="unconfigured" />;
  if (gate.state === "forbidden") return <AdminAccessGate mode="forbidden" role={gate.session.user.role} />;

  let bundle;
  try {
    bundle = await listAdminEditorialBundle(getDb());
  } catch (error) {
    const safe = sanitizeDbError(error);
    return (
      <ErrorState
        title="Unable to load editorial placements"
        description={`PostgreSQL query failed (${safe.code}).`}
      />
    );
  }

  return (
    <EditorialManager
      bySection={bundle.bySection}
      catalogOptions={bundle.catalogOptions}
      collectionOptions={bundle.collectionOptions}
    />
  );
}
