import { ChevronLeft, ChevronRight, Lock } from "lucide-react";
import Link from "next/link";
import { getDb } from "@/db";
import { sanitizeDbError } from "@/db/errors";
import { listAdminAuditLogs } from "@/db/queries/admin";
import { requireAdminPageSession } from "@/lib/auth/admin-access";
import { AdminAccessGate } from "@/components/admin/admin-access-gate";
import { Badge, EmptyState, ErrorState } from "@/components/ui/feedback";
import { Card } from "@/components/ui/surface";

export const dynamic = "force-dynamic";

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const gate = await requireAdminPageSession("/admin/audit", "audit:read");
  if (gate.state === "unconfigured") return <AdminAccessGate mode="unconfigured" />;
  if (gate.state === "forbidden") return <AdminAccessGate mode="forbidden" role={gate.session.user.role} />;

  const params = await searchParams;
  const entityType = typeof params.entityType === "string" ? params.entityType : undefined;
  const actionPrefix =
    typeof params.actionPrefix === "string" ? params.actionPrefix : undefined;
  const page = typeof params.page === "string" ? params.page : "1";

  let data;
  try {
    data = await listAdminAuditLogs(getDb(), {
      entityType: entityType || undefined,
      actionPrefix: actionPrefix || undefined,
      page,
      pageSize: 25,
    });
  } catch (error) {
    const safe = sanitizeDbError(error);
    return (
      <ErrorState
        title="Unable to load audit logs"
        description={`PostgreSQL query failed (${safe.code}). Verify migration 0002_admin_audit_logs.sql is applied.`}
      />
    );
  }

  const totalPages = Math.max(1, Math.ceil(data.total / data.pageSize));
  const buildHref = (p: number) => {
    const sp = new URLSearchParams();
    if (entityType) sp.set("entityType", entityType);
    if (actionPrefix) sp.set("actionPrefix", actionPrefix);
    if (p > 1) sp.set("page", String(p));
    const qs = sp.toString();
    return qs ? `/admin/audit?${qs}` : "/admin/audit";
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Badge variant="violet" icon={<Lock className="h-3.5 w-3.5" />}>
          Append-Only · Read-Only
        </Badge>
        <h1 className="font-display text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
          Audit Log
        </h1>
        <p className="text-sm text-text-secondary">
          {data.total} immutable administrative record(s). Secrets, tokens, and
          passwords are stripped before persistence; edit/delete controls are
          intentionally absent.
        </p>
      </div>

      {/* Filter pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { label: "All", value: "" },
          { label: "Catalog", value: "catalog_item" },
          { label: "Categories", value: "category" },
          { label: "Collections", value: "collection" },
          { label: "Editorial", value: "editorial_placement" },
          { label: "Tags / Genres / Platforms", value: "tag" },
        ].map((chip) => {
          const active = (entityType ?? "") === chip.value;
          const sp = new URLSearchParams();
          if (chip.value) sp.set("entityType", chip.value);
          return (
            <Link
              key={chip.label}
              href={sp.toString() ? `/admin/audit?${sp.toString()}` : "/admin/audit"}
              className={`inline-flex h-9 items-center rounded-full border px-3.5 text-xs font-medium transition ${
                active
                  ? "border-accent-cyan/60 bg-accent-cyan-soft text-accent-cyan"
                  : "border-border bg-surface-card text-text-secondary hover:border-border-strong"
              }`}
            >
              {chip.label}
            </Link>
          );
        })}
      </div>

      {data.logs.length === 0 ? (
        <EmptyState
          title="No audit records match"
          description="Admin create, edit, publish, archive, reorder, and delete actions will appear here automatically."
        />
      ) : (
        <Card padded={false} className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-xs">
              <thead className="border-b border-border-subtle bg-bg-secondary text-text-muted uppercase">
                <tr>
                  <th className="px-4 py-3 font-medium">Timestamp</th>
                  <th className="px-4 py-3 font-medium">Actor</th>
                  <th className="px-4 py-3 font-medium">Action</th>
                  <th className="px-4 py-3 font-medium">Entity</th>
                  <th className="px-4 py-3 font-medium">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {data.logs.map((row) => (
                  <tr key={row.id} className="hover:bg-surface-elevated/35">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-text-muted">
                      {row.createdAt.toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-medium text-text-primary">{row.actorLabel}</span>{" "}
                      <Badge variant={row.actorRole === "OWNER" ? "gold" : "violet"}>
                        {row.actorRole}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-accent-cyan">
                      {row.action}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-text-secondary">
                      {row.entityType}
                    </td>
                    <td className="px-4 py-3 text-text-primary">{row.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-border-subtle bg-bg-secondary/60 px-4 py-3 text-xs text-text-secondary">
            <span>
              Page {data.page} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <Link
                aria-disabled={data.page <= 1}
                href={data.page <= 1 ? "#" : buildHref(data.page - 1)}
                className={`inline-flex h-9 items-center gap-1 rounded-md border border-border px-3 font-medium ${
                  data.page <= 1 ? "pointer-events-none opacity-40" : "hover:border-border-strong"
                }`}
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Prev
              </Link>
              <Link
                aria-disabled={data.page >= totalPages}
                href={data.page >= totalPages ? "#" : buildHref(data.page + 1)}
                className={`inline-flex h-9 items-center gap-1 rounded-md border border-border px-3 font-medium ${
                  data.page >= totalPages ? "pointer-events-none opacity-40" : "hover:border-border-strong"
                }`}
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
