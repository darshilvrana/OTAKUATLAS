"use client";

import {
  Archive,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  Send,
  Tag,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  bulkAssignCatalogCategoryAction,
  bulkUpdateCatalogStatusAction,
  transitionCatalogItemAction,
} from "@/app/admin/actions";
import type { AdminCatalogListItem } from "@/db/queries/admin";
import { getSafeExternalHref } from "@/lib/security/url";
import { OutlineButton, PrimaryButton, SecondaryButton } from "@/components/ui/button";
import { Badge, EmptyState } from "@/components/ui/feedback";
import { Select, TextInput } from "@/components/ui/input";
import { Card } from "@/components/ui/surface";
import { useToast } from "@/components/ui/toast";
import { ConfirmDialog } from "./confirm-dialog";

export interface CatalogTableProps {
  items: AdminCatalogListItem[];
  total: number;
  page: number;
  pageSize: number;
  categories: Array<{ id: string; name: string }>;
  initialFilters: {
    query: string;
    contentType?: string;
    status?: string;
    categoryId?: string;
    publishedState: string;
    dateFrom?: string | null;
    dateTo?: string | null;
    sort: string;
  };
}

const STATUS_BADGE: Record<
  AdminCatalogListItem["status"],
  "mint" | "warning" | "neutral"
> = {
  PUBLISHED: "mint",
  DRAFT: "warning",
  ARCHIVED: "neutral",
};

export function CatalogTable({
  items,
  total,
  page,
  pageSize,
  categories,
  initialFilters,
}: CatalogTableProps) {
  const router = useRouter();
  const { push } = useToast();

  const [query, setQuery] = useState(initialFilters.query);
  const [contentType, setContentType] = useState(initialFilters.contentType ?? "");
  const [status, setStatus] = useState(initialFilters.status ?? "");
  const [categoryId, setCategoryId] = useState(initialFilters.categoryId ?? "");
  const [publishedState, setPublishedState] = useState(initialFilters.publishedState);
  const [dateFrom, setDateFrom] = useState(initialFilters.dateFrom ?? "");
  const [dateTo, setDateTo] = useState(initialFilters.dateTo ?? "");
  const [sort, setSort] = useState(initialFilters.sort);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkCategoryId, setBulkCategoryId] = useState(categories[0]?.id ?? "");
  const [confirmBulk, setConfirmBulk] = useState<
    null | { status: "PUBLISHED" | "DRAFT" | "ARCHIVED"; label: string }
  >(null);
  const [busy, setBusy] = useState(false);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const allSelected = items.length > 0 && items.every((i) => selectedIds.includes(i.id));

  function buildUrl(nextPage: number) {
    const params = new URLSearchParams();
    if (query.trim()) params.set("query", query.trim());
    if (contentType) params.set("contentType", contentType);
    if (status) params.set("status", status);
    if (categoryId) params.set("categoryId", categoryId);
    if (publishedState && publishedState !== "all") {
      params.set("publishedState", publishedState);
    }
    if (dateFrom) params.set("dateFrom", dateFrom);
    if (dateTo) params.set("dateTo", dateTo);
    if (sort && sort !== "updated_desc") params.set("sort", sort);
    if (nextPage > 1) params.set("page", String(nextPage));
    const qs = params.toString();
    return qs ? `/admin/catalog?${qs}` : "/admin/catalog";
  }

  function applyFilters(event?: FormEvent) {
    event?.preventDefault();
    setSelectedIds([]);
    router.push(buildUrl(1));
  }

  function toggleAll() {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(items.map((i) => i.id));
    }
  }

  function toggleRow(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  async function runBulkStatus(targetStatus: "PUBLISHED" | "DRAFT" | "ARCHIVED") {
    if (selectedIds.length === 0) return;
    setBusy(true);
    try {
      const res = await bulkUpdateCatalogStatusAction({
        ids: selectedIds,
        status: targetStatus,
      });
      if (!res.ok) {
        push({ title: "Bulk update failed", description: res.error, variant: "error" });
        return;
      }
      push({ title: "Bulk update complete", description: res.message, variant: "success" });
      setSelectedIds([]);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function runBulkCategory() {
    if (selectedIds.length === 0 || !bulkCategoryId) return;
    setBusy(true);
    try {
      const res = await bulkAssignCatalogCategoryAction({
        ids: selectedIds,
        categoryId: bulkCategoryId,
        mode: "add",
      });
      if (!res.ok) {
        push({ title: "Assignment failed", description: res.error, variant: "error" });
        return;
      }
      push({ title: "Categories assigned", description: res.message, variant: "success" });
      setSelectedIds([]);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function quickTransition(id: string, transition: "publish" | "unpublish" | "archive" | "restore") {
    setBusy(true);
    try {
      const res = await transitionCatalogItemAction({ id, transition });
      if (!res.ok) {
        push({ title: "Status update failed", description: res.error, variant: "error" });
        return;
      }
      push({ title: "Status updated", description: res.message, variant: "success" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header + Quick Create */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
            Catalog Management
          </h1>
          <p className="text-sm text-text-secondary">
            {total} record(s) matching current filters.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/catalog/new?type=ANIME"
            className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-surface-card px-3 text-xs font-medium text-text-secondary hover:border-border-strong hover:text-text-primary"
          >
            + Anime
          </Link>
          <Link
            href="/admin/catalog/new?type=MANGA"
            className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-surface-card px-3 text-xs font-medium text-text-secondary hover:border-border-strong hover:text-text-primary"
          >
            + Manga
          </Link>
          <Link
            href="/admin/catalog/new?type=NOVEL"
            className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-surface-card px-3 text-xs font-medium text-text-secondary hover:border-border-strong hover:text-text-primary"
          >
            + Novel
          </Link>
          <Link
            href="/admin/catalog/new?type=GAME"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-brand-primary px-4 text-xs font-medium text-text-on-brand hover:bg-brand-primary-hover"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New Entry
          </Link>
        </div>
      </div>

      {/* Filters */}
      <Card className="p-4 sm:p-5">
        <form onSubmit={applyFilters} className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            <TextInput
              label="Search"
              placeholder="Title, slug, subcategory..."
              leftIcon={<Search className="h-4 w-4" />}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <Select
              label="Content type"
              value={contentType}
              onChange={(e) => setContentType(e.target.value)}
              options={[
                { value: "", label: "All types" },
                { value: "ANIME", label: "Anime" },
                { value: "MANGA", label: "Manga" },
                { value: "NOVEL", label: "Novels" },
                { value: "GAME", label: "Games" },
              ]}
            />
            <Select
              label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              options={[
                { value: "", label: "Any status" },
                { value: "DRAFT", label: "Draft" },
                { value: "PUBLISHED", label: "Published" },
                { value: "ARCHIVED", label: "Archived" },
              ]}
            />
            <Select
              label="Category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              options={[
                { value: "", label: "All categories" },
                ...categories.map((c) => ({ value: c.id, label: c.name })),
              ]}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Select
              label="Publication state"
              value={publishedState}
              onChange={(e) => setPublishedState(e.target.value)}
              options={[
                { value: "all", label: "All states" },
                { value: "published", label: "Published" },
                { value: "unpublished", label: "Unpublished (Draft)" },
                { value: "archived", label: "Archived" },
              ]}
            />
            <TextInput
              label="Created from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
            <TextInput
              label="Created to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
            <Select
              label="Sort"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              options={[
                { value: "updated_desc", label: "Recently updated" },
                { value: "created_desc", label: "Recently created" },
                { value: "published_desc", label: "Recently published" },
                { value: "title_asc", label: "Title A–Z" },
              ]}
            />
            <div className="flex items-end gap-2">
              <PrimaryButton type="submit" className="flex-1">
                Apply
              </PrimaryButton>
              <OutlineButton
                type="button"
                onClick={() => {
                  setQuery("");
                  setContentType("");
                  setStatus("");
                  setCategoryId("");
                  setPublishedState("all");
                  setDateFrom("");
                  setDateTo("");
                  setSort("updated_desc");
                  router.push("/admin/catalog");
                }}
              >
                Reset
              </OutlineButton>
            </div>
          </div>
        </form>
      </Card>

      {/* Bulk Toolbar */}
      {selectedIds.length > 0 && (
        <Card className="flex flex-col gap-3 border-brand-primary/50 bg-brand-primary-soft/40 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2 text-sm font-medium text-text-primary">
            <CheckSquare className="h-4 w-4 text-accent-cyan" aria-hidden="true" />
            <span>{selectedIds.length} selected</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SecondaryButton
              size="sm"
              disabled={busy}
              leftIcon={<Send className="h-3.5 w-3.5" />}
              onClick={() => setConfirmBulk({ status: "PUBLISHED", label: "Publish selected" })}
            >
              Publish
            </SecondaryButton>
            <OutlineButton
              size="sm"
              disabled={busy}
              onClick={() => setConfirmBulk({ status: "DRAFT", label: "Move selected to Draft" })}
            >
              Unpublish
            </OutlineButton>
            <OutlineButton
              size="sm"
              disabled={busy}
              leftIcon={<Archive className="h-3.5 w-3.5" />}
              onClick={() => setConfirmBulk({ status: "ARCHIVED", label: "Archive selected" })}
            >
              Archive
            </OutlineButton>
            {categories.length > 0 && (
              <div className="flex items-center gap-2">
                <Select
                  aria-label="Category for bulk assignment"
                  wrapperClassName="w-48"
                  className="h-9 min-h-[36px] md:h-9 md:min-h-[36px] text-xs"
                  value={bulkCategoryId}
                  onChange={(e) => setBulkCategoryId(e.target.value)}
                  options={categories.map((c) => ({ value: c.id, label: c.name }))}
                />
                <SecondaryButton
                  size="sm"
                  disabled={busy}
                  leftIcon={<Tag className="h-3.5 w-3.5" />}
                  onClick={runBulkCategory}
                >
                  Assign
                </SecondaryButton>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Results */}
      {items.length === 0 ? (
        <EmptyState
          title="No catalog entries found"
          description="Try broadening your filters or create your first General discovery entry."
          action={
            <Link
              href="/admin/catalog/new"
              className="inline-flex h-10 items-center justify-center rounded-md bg-brand-primary px-4 text-xs font-medium text-text-on-brand hover:bg-brand-primary-hover"
            >
              Create catalog entry
            </Link>
          }
        />
      ) : (
        <Card padded={false} className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead className="border-b border-border-subtle bg-bg-secondary text-xs text-text-muted uppercase">
                <tr>
                  <th className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label="Select all entries on page"
                      checked={allSelected}
                      onChange={toggleAll}
                      className="h-4 w-4 cursor-pointer accent-brand-primary"
                    />
                  </th>
                  <th className="px-4 py-3 font-medium">Entry</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Categories</th>
                  <th className="px-4 py-3 font-medium">Updated</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {items.map((item) => {
                  const safeHref = item.primaryExternalUrl
                    ? getSafeExternalHref(item.primaryExternalUrl)
                    : null;
                  return (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-surface-elevated/40"
                    >
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          aria-label={`Select ${item.title}`}
                          checked={selectedIds.includes(item.id)}
                          onChange={() => toggleRow(item.id)}
                          className="h-4 w-4 cursor-pointer accent-brand-primary"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="space-y-0.5">
                          <Link
                            href={`/admin/catalog/${item.id}`}
                            className="font-semibold text-text-primary hover:text-accent-cyan"
                          >
                            {item.title}
                          </Link>
                          <div className="flex items-center gap-2 font-mono text-[11px] text-text-muted">
                            <span>{item.slug}</span>
                            {item.isFixture && (
                              <Badge variant="gold">Fixture</Badge>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="cyan">{item.contentType}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={STATUS_BADGE[item.status]}>{item.status}</Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-text-secondary">
                        {item.categoryNames.length > 0
                          ? item.categoryNames.slice(0, 3).join(", ")
                          : "—"}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-text-muted">
                        {new Date(item.updatedAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {item.status !== "PUBLISHED" && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => quickTransition(item.id, "publish")}
                              className="cursor-pointer rounded-md border border-border px-2.5 py-1 text-xs font-medium text-accent-mint hover:bg-accent-mint-soft"
                            >
                              Publish
                            </button>
                          )}
                          {item.status === "PUBLISHED" && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => quickTransition(item.id, "unpublish")}
                              className="cursor-pointer rounded-md border border-border px-2.5 py-1 text-xs font-medium text-text-secondary hover:bg-surface-elevated"
                            >
                              Unpublish
                            </button>
                          )}
                          {item.status === "ARCHIVED" ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => quickTransition(item.id, "restore")}
                              className="cursor-pointer rounded-md border border-border px-2.5 py-1 text-xs font-medium text-accent-cyan hover:bg-accent-cyan-soft"
                            >
                              Restore
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => quickTransition(item.id, "archive")}
                              className="cursor-pointer rounded-md border border-border px-2.5 py-1 text-xs font-medium text-text-muted hover:text-status-warning"
                            >
                              Archive
                            </button>
                          )}
                          {safeHref && (
                            <a
                              href={safeHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Open official destination for ${item.title}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-text-muted hover:bg-surface-elevated hover:text-accent-cyan"
                            >
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                          )}
                          <Link
                            href={`/admin/catalog/${item.id}`}
                            aria-label={`Edit ${item.title}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-text-secondary hover:bg-surface-elevated hover:text-text-primary"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between border-t border-border-subtle bg-bg-secondary/60 px-4 py-3 text-xs text-text-secondary">
            <span>
              Page {page} of {totalPages} ({total} total)
            </span>
            <div className="flex items-center gap-2">
              <Link
                aria-disabled={page <= 1}
                href={page <= 1 ? "#" : buildUrl(page - 1)}
                className={`inline-flex h-9 items-center gap-1 rounded-md border border-border px-3 font-medium ${
                  page <= 1
                    ? "pointer-events-none opacity-40"
                    : "hover:border-border-strong hover:text-text-primary"
                }`}
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Prev
              </Link>
              <Link
                aria-disabled={page >= totalPages}
                href={page >= totalPages ? "#" : buildUrl(page + 1)}
                className={`inline-flex h-9 items-center gap-1 rounded-md border border-border px-3 font-medium ${
                  page >= totalPages
                    ? "pointer-events-none opacity-40"
                    : "hover:border-border-strong hover:text-text-primary"
                }`}
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={confirmBulk !== null}
        onClose={() => setConfirmBulk(null)}
        onConfirm={async () => {
          if (confirmBulk) await runBulkStatus(confirmBulk.status);
        }}
        title={confirmBulk?.label ?? "Confirm bulk update"}
        description={`Apply status ${confirmBulk?.status ?? ""} to ${selectedIds.length} selected catalog entry(s)?`}
        confirmLabel="Apply bulk change"
        destructive={confirmBulk?.status === "ARCHIVED"}
        isLoading={busy}
      />
    </div>
  );
}
