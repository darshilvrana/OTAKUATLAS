import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminAccessGate } from "@/components/admin/admin-access-gate";
import { AdminShell } from "@/components/admin/admin-shell";
import { getDb } from "@/db";
import { desc } from "drizzle-orm";
import { auditLogs } from "@/db/schema";
import { requireAdminPageSession } from "@/lib/auth/admin-access";
import { hasPermission } from "@/lib/auth/permissions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Admin Studio | OtakuAtlas",
    template: "%s | OtakuAtlas Admin",
  },
  description: "Protected administration workspace for OtakuAtlas (General).",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: ReactNode }) {
  // Allows MODERATOR into /admin/moderation while every individual page/action enforces its exact permission.
  const gate = await requireAdminPageSession("/admin/moderation", "submission:moderate");

  if (gate.state === "unconfigured") {
    return <AdminAccessGate mode="unconfigured" />;
  }
  if (gate.state === "forbidden") {
    return <AdminAccessGate mode="forbidden" role={gate.session.user.role} />;
  }

  const canManageCatalog = hasPermission(
    gate.session.user.role,
    "catalog:manage",
    gate.session.user.status,
  );

  // Safe recent notifications pulled from real audit logs (empty if table unavailable)
  let recentNotifications: Array<{
    id: string;
    summary: string;
    action: string;
    createdAtIso: string;
  }> = [];
  try {
    const db = getDb();
    const rows = await db
      .select({
        id: auditLogs.id,
        summary: auditLogs.summary,
        action: auditLogs.action,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .limit(5);
    recentNotifications = rows.map((r) => ({
      id: r.id,
      summary: r.summary,
      action: r.action,
      createdAtIso: r.createdAt.toISOString(),
    }));
  } catch {
    recentNotifications = [];
  }

  return (
    <AdminShell
      actor={{
        name: gate.session.user.name,
        email: gate.session.user.email,
        role: gate.session.user.role,
      }}
      canManageCatalog={canManageCatalog}
      recentNotificationCount={recentNotifications.length}
      recentNotifications={recentNotifications}
    >
      {children}
    </AdminShell>
  );
}
