"use client";

import { ArrowDown, ArrowUp, Plus, Trash2, Wand2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  addItemToCollectionAction,
  deleteCollectionAction,
  removeItemFromCollectionAction,
  reorderCollectionItemsAction,
  upsertCollectionAction,
} from "@/app/admin/actions";
import { parseDelimitedList, toSlug } from "@/lib/validation/admin";
import {
  DestructiveButton,
  OutlineButton,
  PrimaryButton,
  SecondaryButton,
} from "@/components/ui/button";
import { Badge } from "@/components/ui/feedback";
import { Select, Textarea, TextInput } from "@/components/ui/input";
import { Card } from "@/components/ui/surface";
import { useToast } from "@/components/ui/toast";
import { ConfirmDialog } from "./confirm-dialog";

export interface CollectionsManagerProps {
  collections: Array<{
    id: string;
    slug: string;
    title: string;
    description: string;
    categoryLabel: string;
    realm: string;
    targetHref: string;
    coverImageUrl: string | null;
    coverAlt: string | null;
    accent: string;
    focusTags: string[];
    status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
    displayOrder: number;
    items: Array<{
      catalogItemId: string;
      displayOrder: number;
      title: string;
      slug: string;
      contentType: string;
      status: string;
    }>;
  }>;
  catalogOptions: Array<{
    id: string;
    title: string;
    slug: string;
    contentType: string;
    status: string;
  }>;
}

export function CollectionsManager({
  collections,
  catalogOptions,
}: CollectionsManagerProps) {
  const router = useRouter();
  const { push } = useToast();

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [categoryLabel, setCategoryLabel] = useState("Starter Guide");
  const [realm, setRealm] = useState("anime");
  const [targetHref, setTargetHref] = useState("/collections");
  const [focusTags, setFocusTags] = useState("");
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED" | "ARCHIVED">("DRAFT");

  const [selectedItemByCol, setSelectedItemByCol] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{ id: string; title: string } | null>(null);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await upsertCollectionAction({
        title,
        slug,
        description,
        categoryLabel,
        realm,
        targetHref,
        status,
        focusTags: parseDelimitedList(focusTags, 10),
        accent: "cyan",
        displayOrder: collections.length,
      });
      if (!res.ok) {
        push({ title: "Collection error", description: res.error, variant: "error" });
        return;
      }
      push({ title: "Collection created", description: res.message, variant: "success" });
      setTitle("");
      setSlug("");
      setDescription("");
      setFocusTags("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function toggleStatus(col: CollectionsManagerProps["collections"][number]) {
    setBusy(true);
    const nextStatus = col.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    try {
      const res = await upsertCollectionAction({
        id: col.id,
        title: col.title,
        slug: col.slug,
        description: col.description,
        categoryLabel: col.categoryLabel,
        realm: col.realm,
        targetHref: col.targetHref,
        coverImageUrl: col.coverImageUrl,
        coverAlt: col.coverAlt,
        status: nextStatus,
        displayOrder: col.displayOrder,
        accent: (["indigo", "violet", "cyan", "mint", "gold"].includes(col.accent)
          ? col.accent
          : "cyan") as "indigo" | "violet" | "cyan" | "mint" | "gold",
        focusTags: col.focusTags,
      });
      if (!res.ok) {
        push({ title: "Status update failed", description: res.error, variant: "error" });
        return;
      }
      push({ title: "Status updated", description: `${col.title} → ${nextStatus}`, variant: "success" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function addItem(collectionId: string) {
    const itemId = selectedItemByCol[collectionId] || catalogOptions[0]?.id;
    if (!itemId) return;
    setBusy(true);
    try {
      const res = await addItemToCollectionAction({ collectionId, catalogItemId: itemId });
      if (!res.ok) {
        push({ title: "Add failed", description: res.error, variant: "error" });
        return;
      }
      push({ title: "Item added", description: res.message, variant: "success" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function removeItem(collectionId: string, catalogItemId: string) {
    setBusy(true);
    try {
      const res = await removeItemFromCollectionAction({ collectionId, catalogItemId });
      if (!res.ok) {
        push({ title: "Remove failed", description: res.error, variant: "error" });
        return;
      }
      push({ title: "Item removed", description: res.message, variant: "info" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function moveItem(
    collection: CollectionsManagerProps["collections"][number],
    index: number,
    delta: -1 | 1,
  ) {
    const target = index + delta;
    if (target < 0 || target >= collection.items.length) return;
    const ids = collection.items.map((x) => x.catalogItemId);
    const [moved] = ids.splice(index, 1);
    if (!moved) return;
    ids.splice(target, 0, moved);

    setBusy(true);
    try {
      const res = await reorderCollectionItemsAction({
        collectionId: collection.id,
        orderedItemIds: ids,
      });
      if (!res.ok) {
        push({ title: "Reorder failed", description: res.error, variant: "error" });
        return;
      }
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!confirmDelete) return;
    setBusy(true);
    try {
      const res = await deleteCollectionAction({ id: confirmDelete.id });
      if (!res.ok) {
        push({ title: "Delete failed", description: res.error, variant: "error" });
        return;
      }
      push({ title: "Deleted", description: res.message, variant: "info" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
          Collection Management
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Curate editorial collections, publish/unpublish them, attach catalog
          entries, and preserve explicit item ordering.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="h-fit p-5">
          <form onSubmit={handleCreate} className="space-y-3">
            <h2 className="font-display text-base font-semibold text-text-primary">
              New Collection
            </h2>
            <TextInput label="Title" required value={title} onChange={(e) => setTitle(e.target.value)} />
            <TextInput
              label="Slug"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value.toLowerCase())}
              rightSlot={
                <button
                  type="button"
                  aria-label="Generate collection slug"
                  onClick={() => setSlug(toSlug(title))}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded text-text-muted hover:text-accent-cyan"
                >
                  <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              }
            />
            <TextInput label="Label" required value={categoryLabel} onChange={(e) => setCategoryLabel(e.target.value)} />
            <Select
              label="Realm"
              value={realm}
              onChange={(e) => setRealm(e.target.value)}
              options={[
                { value: "anime", label: "Anime" },
                { value: "manga", label: "Manga" },
                { value: "novels", label: "Novels" },
                { value: "games", label: "Games" },
                { value: "mixed", label: "Mixed" },
              ]}
            />
            <TextInput label="Target href" required value={targetHref} onChange={(e) => setTargetHref(e.target.value)} />
            <TextInput label="Focus tags (comma-separated)" value={focusTags} onChange={(e) => setFocusTags(e.target.value)} />
            <Textarea label="Description" required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
            <Select
              label="Initial status"
              value={status}
              onChange={(e) => setStatus(e.target.value as "DRAFT" | "PUBLISHED" | "ARCHIVED")}
              options={[
                { value: "DRAFT", label: "Draft" },
                { value: "PUBLISHED", label: "Published" },
                { value: "ARCHIVED", label: "Archived" },
              ]}
            />
            <PrimaryButton type="submit" className="w-full" isLoading={busy} leftIcon={<Plus className="h-4 w-4" />}>
              Create collection
            </PrimaryButton>
          </form>
        </Card>

        <div className="space-y-4 lg:col-span-2">
          {collections.length === 0 ? (
            <Card className="py-10 text-center text-sm text-text-muted">
              No collections exist yet. Create your first curated collection on the left.
            </Card>
          ) : (
            collections.map((col) => (
              <Card key={col.id} className="space-y-4 p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-lg font-semibold text-text-primary">
                        {col.title}
                      </h3>
                      <Badge variant={col.status === "PUBLISHED" ? "mint" : "warning"}>
                        {col.status}
                      </Badge>
                      <Badge variant="cyan">{col.realm}</Badge>
                    </div>
                    <p className="text-xs text-text-secondary">{col.description}</p>
                    <p className="font-mono text-[11px] text-text-muted">
                      {col.slug} · {col.targetHref}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <OutlineButton size="sm" disabled={busy} onClick={() => toggleStatus(col)}>
                      {col.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                    </OutlineButton>
                    <DestructiveButton
                      size="sm"
                      disabled={busy}
                      onClick={() => setConfirmDelete({ id: col.id, title: col.title })}
                    >
                      Delete
                    </DestructiveButton>
                  </div>
                </div>

                {/* Ordered items */}
                <div className="space-y-2 border-t border-border-subtle pt-3">
                  <p className="text-xs font-semibold text-text-secondary">
                    Ordered items ({col.items.length})
                  </p>
                  {col.items.length === 0 ? (
                    <p className="text-xs text-text-muted">No catalog items linked yet.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {col.items.map((entry, idx) => (
                        <div
                          key={entry.catalogItemId}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border-subtle bg-bg-secondary px-3 py-2 text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-text-muted">{idx + 1}.</span>
                            <span className="font-medium text-text-primary">{entry.title}</span>
                            <Badge variant="neutral">{entry.contentType}</Badge>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={busy || idx === 0}
                              aria-label={`Move ${entry.title} up`}
                              onClick={() => moveItem(col, idx, -1)}
                              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-border text-text-secondary hover:text-accent-cyan disabled:opacity-35"
                            >
                              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={busy || idx === col.items.length - 1}
                              aria-label={`Move ${entry.title} down`}
                              onClick={() => moveItem(col, idx, 1)}
                              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-border text-text-secondary hover:text-accent-cyan disabled:opacity-35"
                            >
                              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              aria-label={`Remove ${entry.title}`}
                              onClick={() => removeItem(col.id, entry.catalogItemId)}
                              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-border text-status-error hover:bg-status-error-soft"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {catalogOptions.length > 0 && (
                    <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:items-center">
                      <Select
                        aria-label={`Select item to add to ${col.title}`}
                        wrapperClassName="flex-1"
                        className="text-xs"
                        value={selectedItemByCol[col.id] ?? catalogOptions[0]?.id ?? ""}
                        onChange={(e) =>
                          setSelectedItemByCol((prev) => ({
                            ...prev,
                            [col.id]: e.target.value,
                          }))
                        }
                        options={catalogOptions.map((opt) => ({
                          value: opt.id,
                          label: `[${opt.contentType}] ${opt.title}`,
                        }))}
                      />
                      <SecondaryButton size="sm" disabled={busy} onClick={() => addItem(col.id)}>
                        Add item
                      </SecondaryButton>
                    </div>
                  )}
                </div>
              </Card>
            ))
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete !== null}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
        title="Delete collection"
        description={`Delete collection "${confirmDelete?.title ?? ""}"? Linked catalog entries themselves will remain intact.`}
        confirmLabel="Delete collection"
        destructive
        isLoading={busy}
      />
    </div>
  );
}
