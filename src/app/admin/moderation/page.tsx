import { getDb } from "@/db";
import { sanitizeDbError } from "@/db/errors";
import { loadModerationDashboardData } from "@/db/queries/community";
import { requireAdminPageSession } from "@/lib/auth/admin-access";
import { hasPermission } from "@/lib/auth/permissions";
import { AdminAccessGate } from "@/components/admin/admin-access-gate";
import { ModerationDashboard } from "@/components/admin/moderation-dashboard";
import { ErrorState } from "@/components/ui/feedback";

export const dynamic = "force-dynamic";

export default async function AdminModerationPage() {
  const gate = await requireAdminPageSession("/admin/moderation", "submission:moderate");
  if (gate.state === "unconfigured") return <AdminAccessGate mode="unconfigured" />;
  if (gate.state === "forbidden") {
    return <AdminAccessGate mode="forbidden" role={gate.session.user.role} />;
  }

  let data;
  try {
    data = await loadModerationDashboardData(getDb());
  } catch (error) {
    const safe = sanitizeDbError(error);
    return (
      <ErrorState
        title="Unable to load moderation queue"
        description={`PostgreSQL query failed (${safe.code}). Verify migration 0005_community_moderation.sql is applied.`}
      />
    );
  }

  return (
    <ModerationDashboard
      canApproveToCatalog={hasPermission(
        gate.session.user.role,
        "catalog:manage",
        gate.session.user.status,
      )}
      submissions={data.submissions.map((s) => ({
        ...s,
        createdAtIso: s.createdAt.toISOString(),
      }))}
      reviews={data.reviews.map((r) => ({
        ...r,
        createdAtIso: r.createdAt.toISOString(),
      }))}
      reports={data.reports.map((rep) => ({
        ...rep,
        createdAtIso: rep.createdAt.toISOString(),
      }))}
      history={data.history.map((h) => ({
        ...h,
        createdAtIso: h.createdAt.toISOString(),
      }))}
    />
  );
}
