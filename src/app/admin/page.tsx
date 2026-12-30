import {
  ArrowRight,
  BookOpen,
  Gamepad2,
  Image as ImageIcon,
  Layers,
  Plus,
  ScrollText,
  Sparkles,
  Tags,
  Tv,
} from "lucide-react";
import Link from "next/link";
import { getDb } from "@/db";
import { sanitizeDbError } from "@/db/errors";
import { getAdminDashboardMetrics } from "@/db/queries/admin";
import { requireAdminPageSession } from "@/lib/auth/admin-access";
import { isMediaStorageConfigured } from "@/lib/storage/media-storage";
import { AdminAccessGate } from "@/components/admin/admin-access-gate";
import { Badge, ErrorState } from "@/components/ui/feedback";
import { Card } from "@/components/ui/surface";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const gate = await requireAdminPageSession("/admin", "catalog:manage");
  if (gate.state === "unconfigured") return <AdminAccessGate mode="unconfigured" />;
  if (gate.state === "forbidden") {
    return <AdminAccessGate mode="forbidden" role={gate.session.user.role} />;
  }

  let metrics;
  try {
    metrics = await getAdminDashboardMetrics(getDb());
  } catch (error) {
    const safe = sanitizeDbError(error);
    return (
      <ErrorState
        title="Unable to load live database metrics"
        description={`PostgreSQL query failed (${safe.code}). Verify migrations 0000–0002 are applied.`}
      />
    );
  }

  const storageConfigured = isMediaStorageConfigured();

  const kpis = [
    {
      label: "Catalog Entries",
      value: metrics.catalogTotal,
      detail: `${metrics.byStatus.PUBLISHED} published · ${metrics.byStatus.DRAFT} draft · ${metrics.byStatus.ARCHIVED} archived`,
      href: "/admin/catalog",
    },
    {
      label: "Taxonomy Terms",
      value:
        metrics.categoriesCount +
        metrics.tagsCount +
        metrics.genresCount +
        metrics.platformsCount,
      detail: `${metrics.categoriesCount} categories · ${metrics.tagsCount} tags · ${metrics.genresCount} genres · ${metrics.platformsCount} platforms`,
      href: "/admin/taxonomy",
    },
    {
      label: "Collections",
      value: metrics.collectionsTotal,
      detail: `${metrics.collectionsPublished} published`,
      href: "/admin/collections",
    },
    {
      label: "Active Editorial Slots",
      value: metrics.editorialActiveCount,
      detail: "Curated selections (not measured traffic)",
      href: "/admin/editorial",
    },
  ];

  const typeRows = [
    { label: "Anime", count: metrics.byContentType.ANIME, icon: Tv, href: "/admin/catalog?contentType=ANIME" },
    { label: "Manga", count: metrics.byContentType.MANGA, icon: BookOpen, href: "/admin/catalog?contentType=MANGA" },
    { label: "Novels", count: metrics.byContentType.NOVEL, icon: BookOpen, href: "/admin/catalog?contentType=NOVEL" },
    { label: "Games", count: metrics.byContentType.GAME, icon: Gamepad2, href: "/admin/catalog?contentType=GAME" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <Badge variant="cyan">Live PostgreSQL Metrics</Badge>
          <h1 className="font-display text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
            Admin Overview
          </h1>
          <p className="text-sm text-text-secondary">
            Manage the OtakuAtlas General discovery directory. Every count below
            is queried directly from PostgreSQL.
          </p>
        </div>
        <Link
          href="/admin/catalog/new"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-brand-primary px-4 text-sm font-medium text-text-on-brand transition hover:bg-brand-primary-hover md:h-10"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Catalog Entry
        </Link>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <Link key={kpi.label} href={kpi.href} className="group block">
            <Card className="h-full space-y-2 p-5 transition group-hover:border-brand-primary/60 group-hover:shadow-glow-indigo">
              <p className="text-xs font-medium text-text-muted uppercase tracking-wider">
                {kpi.label}
              </p>
              <p className="font-display text-3xl font-bold tabular-nums text-text-primary">
                {kpi.value}
              </p>
              <p className="text-xs text-text-secondary">{kpi.detail}</p>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Content type breakdown */}
        <Card className="space-y-4 p-5 lg:col-span-1">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-text-primary">
              By Content Type
            </h2>
            <Link
              href="/admin/catalog"
              className="text-xs font-medium text-accent-cyan hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="space-y-2">
            {typeRows.map(({ label, count, icon: Icon, href }) => (
              <Link
                key={label}
                href={href}
                className="flex min-h-[44px] items-center justify-between rounded-lg border border-border-subtle bg-bg-secondary px-3.5 py-2.5 text-sm transition hover:border-border-strong"
              >
                <span className="flex items-center gap-2.5 text-text-primary">
                  <Icon className="h-4 w-4 text-accent-cyan" aria-hidden="true" />
                  {label}
                </span>
                <span className="font-mono text-sm font-semibold tabular-nums text-text-primary">
                  {count}
                </span>
              </Link>
            ))}
          </div>
        </Card>

        {/* Recent audit logs */}
        <Card className="space-y-4 p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-text-primary">
                Recent Audit Activity
              </h2>
              <p className="text-xs text-text-muted">
                {metrics.auditTotal} total immutable entries recorded
              </p>
            </div>
            <Link
              href="/admin/audit"
              className="inline-flex items-center gap-1 text-xs font-medium text-accent-cyan hover:underline"
            >
              View full log
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {metrics.recentAuditLogs.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-xs text-text-muted">
              No administrative actions have been recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-border-subtle">
              {metrics.recentAuditLogs.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="truncate text-sm text-text-primary">
                      {entry.summary}
                    </p>
                    <p className="font-mono text-[11px] text-text-muted">
                      {entry.actorLabel} ({entry.actorRole}) · {entry.action}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-text-muted">
                    {entry.createdAt.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Quick management cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { title: "Taxonomy", desc: "Categories, tags, genres, platforms", href: "/admin/taxonomy", icon: Tags },
          { title: "Collections", desc: "Curate & reorder item groups", href: "/admin/collections", icon: Layers },
          { title: "Editorial Slots", desc: "Homepage featured & spotlight order", href: "/admin/editorial", icon: Sparkles },
          {
            title: "Media Storage",
            desc: storageConfigured ? "Object storage active" : "Safe URL mode (S3 not wired)",
            href: "/admin/media",
            icon: ImageIcon,
          },
        ].map(({ title, desc, href, icon: Icon }) => (
          <Link key={href} href={href} className="group block">
            <Card className="flex items-start gap-3 p-4 transition group-hover:border-accent-cyan/50">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-cyan-soft text-accent-cyan">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-text-primary">{title}</p>
                <p className="mt-0.5 text-xs text-text-muted">{desc}</p>
              </div>
            </Card>
          </Link>
        ))}
      </div>

      <div className="flex items-center gap-2 rounded-lg border border-border-subtle bg-bg-secondary px-4 py-3 text-xs text-text-muted">
        <ScrollText className="h-4 w-4 shrink-0 text-accent-cyan" aria-hidden="true" />
        <span>
          Editorial placements are strictly labeled as curated selections and are
          never presented as measured traffic or popularity metrics.
        </span>
      </div>
    </div>
  );
}
