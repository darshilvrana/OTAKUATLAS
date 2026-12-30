"use client";

import { Plus, Trash2, Wand2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  deleteCategoryAction,
  deleteGenreAction,
  deletePlatformAction,
  deleteTagAction,
  upsertCategoryAction,
  upsertGenreAction,
  upsertPlatformAction,
  upsertTagAction,
} from "@/app/admin/actions";
import { toSlug } from "@/lib/validation/admin";
import { DestructiveButton, PrimaryButton } from "@/components/ui/button";
import { Badge } from "@/components/ui/feedback";
import { Checkbox, Select, Textarea, TextInput } from "@/components/ui/input";
import { Tabs } from "@/components/ui/overlay";
import { Card } from "@/components/ui/surface";
import { useToast } from "@/components/ui/toast";
import { ConfirmDialog } from "./confirm-dialog";

export interface TaxonomyManagerProps {
  categories: Array<{
    id: string;
    name: string;
    slug: string;
    description: string;
    groupName: string;
    href: string;
    icon: string;
    accent: string;
    parentId: string | null;
    displayOrder: number;
    isActive: boolean;
    itemCount: number;
  }>;
  tags: Array<{ id: string; name: string; slug: string; description: string | null; itemCount: number }>;
  genres: Array<{ id: string; name: string; slug: string; description: string | null; itemCount: number }>;
  platforms: Array<{
    id: string;
    name: string;
    slug: string;
    platformType: string;
    description: string | null;
    itemCount: number;
  }>;
}

export function TaxonomyManager({
  categories,
  tags,
  genres,
  platforms,
}: TaxonomyManagerProps) {
  const router = useRouter();
  const { push } = useToast();

  // Category state
  const [catName, setCatName] = useState("");
  const [catSlug, setCatSlug] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [catGroup, setCatGroup] = useState("Watch & Read");
  const [catHref, setCatHref] = useState("/explore");
  const [catParentId, setCatParentId] = useState("");
  const [catActive, setCatActive] = useState(true);
  const [catOrder, setCatOrder] = useState("0");

  // Tag / Genre state
  const [tagName, setTagName] = useState("");
  const [tagSlug, setTagSlug] = useState("");
  const [genreName, setGenreName] = useState("");
  const [genreSlug, setGenreSlug] = useState("");

  // Platform state
  const [platName, setPlatName] = useState("");
  const [platSlug, setPlatSlug] = useState("");
  const [platType, setPlatType] = useState("WEB");

  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<
    null | { kind: "category" | "tag" | "genre" | "platform"; id: string; name: string }
  >(null);

  const catNameMap = new Map(categories.map((c) => [c.id, c.name]));

  async function submitCategory(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await upsertCategoryAction({
        name: catName,
        slug: catSlug,
        description: catDesc,
        groupName: catGroup,
        href: catHref,
        parentId: catParentId || null,
        displayOrder: Number(catOrder) || 0,
        isActive: catActive,
        icon: "compass",
        accent: "cyan",
      });
      if (!res.ok) {
        push({ title: "Category error", description: res.error, variant: "error" });
        return;
      }
      push({ title: "Category saved", description: res.message, variant: "success" });
      setCatName("");
      setCatSlug("");
      setCatDesc("");
      setCatParentId("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function submitSimpleTerm(kind: "tag" | "genre", e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res =
        kind === "tag"
          ? await upsertTagAction({ name: tagName, slug: tagSlug })
          : await upsertGenreAction({ name: genreName, slug: genreSlug });
      if (!res.ok) {
        push({ title: `Failed to save ${kind}`, description: res.error, variant: "error" });
        return;
      }
      push({ title: `${kind} saved`, description: res.message, variant: "success" });
      if (kind === "tag") {
        setTagName("");
        setTagSlug("");
      } else {
        setGenreName("");
        setGenreSlug("");
      }
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function submitPlatform(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await upsertPlatformAction({
        name: platName,
        slug: platSlug,
        platformType: platType,
      });
      if (!res.ok) {
        push({ title: "Platform error", description: res.error, variant: "error" });
        return;
      }
      push({ title: "Platform saved", description: res.message, variant: "success" });
      setPlatName("");
      setPlatSlug("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function executeDelete() {
    if (!confirmDelete) return;
    setBusy(true);
    try {
      const res =
        confirmDelete.kind === "category"
          ? await deleteCategoryAction({ id: confirmDelete.id })
          : confirmDelete.kind === "tag"
            ? await deleteTagAction({ id: confirmDelete.id })
            : confirmDelete.kind === "genre"
              ? await deleteGenreAction({ id: confirmDelete.id })
              : await deletePlatformAction({ id: confirmDelete.id });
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
          Taxonomy Management
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Manage hierarchical categories (with server-side cycle prevention),
          tags, genres, and delivery platforms.
        </p>
      </div>

      <Tabs
        items={[
          {
            id: "categories",
            label: `Categories (${categories.length})`,
            content: (
              <div className="grid gap-6 lg:grid-cols-3">
                <Card className="p-5">
                  <form onSubmit={submitCategory} className="space-y-3">
                    <h2 className="font-display text-base font-semibold text-text-primary">
                      Add Category
                    </h2>
                    <TextInput label="Name" required value={catName} onChange={(e) => setCatName(e.target.value)} />
                    <TextInput
                      label="Slug"
                      required
                      value={catSlug}
                      onChange={(e) => setCatSlug(e.target.value.toLowerCase())}
                      rightSlot={
                        <button
                          type="button"
                          aria-label="Generate category slug"
                          onClick={() => setCatSlug(toSlug(catName))}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded text-text-muted hover:text-accent-cyan"
                        >
                          <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      }
                    />
                    <TextInput label="Group" required value={catGroup} onChange={(e) => setCatGroup(e.target.value)} />
                    <TextInput label="Internal href" required value={catHref} onChange={(e) => setCatHref(e.target.value)} />
                    <Select
                      label="Parent category (optional)"
                      value={catParentId}
                      onChange={(e) => setCatParentId(e.target.value)}
                      options={[
                        { value: "", label: "Top-level (no parent)" },
                        ...categories.map((c) => ({ value: c.id, label: c.name })),
                      ]}
                    />
                    <TextInput label="Display order" type="number" min={0} value={catOrder} onChange={(e) => setCatOrder(e.target.value)} />
                    <Textarea label="Description" required rows={2} value={catDesc} onChange={(e) => setCatDesc(e.target.value)} />
                    <Checkbox label="Active" checked={catActive} onChange={(e) => setCatActive(e.target.checked)} />
                    <PrimaryButton type="submit" className="w-full" isLoading={busy} leftIcon={<Plus className="h-4 w-4" />}>
                      Add category
                    </PrimaryButton>
                  </form>
                </Card>

                <Card className="space-y-2 p-5 lg:col-span-2">
                  {categories.length === 0 ? (
                    <p className="py-6 text-center text-xs text-text-muted">No categories yet.</p>
                  ) : (
                    categories.map((cat) => (
                      <div key={cat.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-subtle bg-bg-secondary px-4 py-3">
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-text-primary">{cat.name}</span>
                            <Badge variant="neutral">{cat.groupName}</Badge>
                            {!cat.isActive && <Badge variant="warning">Inactive</Badge>}
                            <Badge variant="cyan">{cat.itemCount} item(s)</Badge>
                          </div>
                          <p className="font-mono text-[11px] text-text-muted">
                            {cat.slug} · {cat.href}
                            {cat.parentId ? ` · parent: ${catNameMap.get(cat.parentId) ?? "unknown"}` : ""}
                          </p>
                        </div>
                        <DestructiveButton
                          size="sm"
                          onClick={() => setConfirmDelete({ kind: "category", id: cat.id, name: cat.name })}
                          leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                        >
                          Delete
                        </DestructiveButton>
                      </div>
                    ))
                  )}
                </Card>
              </div>
            ),
          },
          {
            id: "tags",
            label: `Tags (${tags.length})`,
            content: (
              <div className="grid gap-6 lg:grid-cols-3">
                <Card className="p-5">
                  <form onSubmit={(e) => submitSimpleTerm("tag", e)} className="space-y-3">
                    <h2 className="font-display text-base font-semibold text-text-primary">Add Tag</h2>
                    <TextInput label="Name" required value={tagName} onChange={(e) => setTagName(e.target.value)} />
                    <TextInput
                      label="Slug"
                      required
                      value={tagSlug}
                      onChange={(e) => setTagSlug(e.target.value.toLowerCase())}
                      rightSlot={
                        <button type="button" aria-label="Generate tag slug" onClick={() => setTagSlug(toSlug(tagName))} className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded text-text-muted hover:text-accent-cyan">
                          <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      }
                    />
                    <PrimaryButton type="submit" className="w-full" isLoading={busy} leftIcon={<Plus className="h-4 w-4" />}>
                      Add tag
                    </PrimaryButton>
                  </form>
                </Card>
                <Card className="space-y-2 p-5 lg:col-span-2">
                  {tags.length === 0 ? (
                    <p className="py-6 text-center text-xs text-text-muted">No tags yet.</p>
                  ) : (
                    tags.map((tag) => (
                      <div key={tag.id} className="flex items-center justify-between gap-3 rounded-lg border border-border-subtle bg-bg-secondary px-4 py-2.5">
                        <div>
                          <span className="text-sm font-medium text-text-primary">{tag.name}</span>
                          <span className="ml-2 font-mono text-xs text-text-muted">{tag.slug}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="neutral">{tag.itemCount}</Badge>
                          <DestructiveButton size="sm" onClick={() => setConfirmDelete({ kind: "tag", id: tag.id, name: tag.name })}>
                            Delete
                          </DestructiveButton>
                        </div>
                      </div>
                    ))
                  )}
                </Card>
              </div>
            ),
          },
          {
            id: "genres",
            label: `Genres (${genres.length})`,
            content: (
              <div className="grid gap-6 lg:grid-cols-3">
                <Card className="p-5">
                  <form onSubmit={(e) => submitSimpleTerm("genre", e)} className="space-y-3">
                    <h2 className="font-display text-base font-semibold text-text-primary">Add Genre</h2>
                    <TextInput label="Name" required value={genreName} onChange={(e) => setGenreName(e.target.value)} />
                    <TextInput
                      label="Slug"
                      required
                      value={genreSlug}
                      onChange={(e) => setGenreSlug(e.target.value.toLowerCase())}
                      rightSlot={
                        <button type="button" aria-label="Generate genre slug" onClick={() => setGenreSlug(toSlug(genreName))} className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded text-text-muted hover:text-accent-cyan">
                          <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      }
                    />
                    <PrimaryButton type="submit" className="w-full" isLoading={busy} leftIcon={<Plus className="h-4 w-4" />}>
                      Add genre
                    </PrimaryButton>
                  </form>
                </Card>
                <Card className="space-y-2 p-5 lg:col-span-2">
                  {genres.length === 0 ? (
                    <p className="py-6 text-center text-xs text-text-muted">No genres yet.</p>
                  ) : (
                    genres.map((genre) => (
                      <div key={genre.id} className="flex items-center justify-between gap-3 rounded-lg border border-border-subtle bg-bg-secondary px-4 py-2.5">
                        <div>
                          <span className="text-sm font-medium text-text-primary">{genre.name}</span>
                          <span className="ml-2 font-mono text-xs text-text-muted">{genre.slug}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="neutral">{genre.itemCount}</Badge>
                          <DestructiveButton size="sm" onClick={() => setConfirmDelete({ kind: "genre", id: genre.id, name: genre.name })}>
                            Delete
                          </DestructiveButton>
                        </div>
                      </div>
                    ))
                  )}
                </Card>
              </div>
            ),
          },
          {
            id: "platforms",
            label: `Platforms (${platforms.length})`,
            content: (
              <div className="grid gap-6 lg:grid-cols-3">
                <Card className="p-5">
                  <form onSubmit={submitPlatform} className="space-y-3">
                    <h2 className="font-display text-base font-semibold text-text-primary">Add Platform</h2>
                    <TextInput label="Name" required value={platName} onChange={(e) => setPlatName(e.target.value)} />
                    <TextInput
                      label="Slug"
                      required
                      value={platSlug}
                      onChange={(e) => setPlatSlug(e.target.value.toLowerCase())}
                      rightSlot={
                        <button type="button" aria-label="Generate platform slug" onClick={() => setPlatSlug(toSlug(platName))} className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded text-text-muted hover:text-accent-cyan">
                          <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      }
                    />
                    <Select
                      label="Platform type"
                      value={platType}
                      onChange={(e) => setPlatType(e.target.value)}
                      options={[
                        { value: "WEB", label: "Web" },
                        { value: "MOBILE", label: "Mobile" },
                        { value: "DESKTOP", label: "Desktop" },
                        { value: "CONSOLE", label: "Console" },
                        { value: "BROWSER", label: "Browser" },
                        { value: "E_READER", label: "E-Reader" },
                      ]}
                    />
                    <PrimaryButton type="submit" className="w-full" isLoading={busy} leftIcon={<Plus className="h-4 w-4" />}>
                      Add platform
                    </PrimaryButton>
                  </form>
                </Card>
                <Card className="space-y-2 p-5 lg:col-span-2">
                  {platforms.length === 0 ? (
                    <p className="py-6 text-center text-xs text-text-muted">No platforms yet.</p>
                  ) : (
                    platforms.map((plat) => (
                      <div key={plat.id} className="flex items-center justify-between gap-3 rounded-lg border border-border-subtle bg-bg-secondary px-4 py-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-medium text-text-primary">{plat.name}</span>
                          <Badge variant="cyan">{plat.platformType}</Badge>
                          <span className="font-mono text-xs text-text-muted">{plat.slug}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="neutral">{plat.itemCount}</Badge>
                          <DestructiveButton size="sm" onClick={() => setConfirmDelete({ kind: "platform", id: plat.id, name: plat.name })}>
                            Delete
                          </DestructiveButton>
                        </div>
                      </div>
                    ))
                  )}
                </Card>
              </div>
            ),
          },
        ]}
      />

      <ConfirmDialog
        open={confirmDelete !== null}
        onClose={() => setConfirmDelete(null)}
        onConfirm={executeDelete}
        title={`Delete ${confirmDelete?.kind ?? "term"}`}
        description={`Remove "${confirmDelete?.name ?? ""}"? Linked catalog associations will cascade cleanly.`}
        confirmLabel="Delete"
        destructive
        isLoading={busy}
      />
    </div>
  );
}
