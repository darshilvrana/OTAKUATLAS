"use client";

import { ArrowDown, ArrowUp, Info, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  deleteEditorialPlacementAction,
  reorderEditorialPlacementsAction,
  upsertEditorialPlacementAction,
} from "@/app/admin/actions";
import type { EditorialSectionKey } from "@/db/schema/enums";
import { PrimaryButton } from "@/components/ui/button";
import { Badge } from "@/components/ui/feedback";
import { Checkbox, Select, TextInput } from "@/components/ui/input";
import { Card } from "@/components/ui/surface";
import { useToast } from "@/components/ui/toast";

const SECTIONS: Array<{
  key: EditorialSectionKey;
  label: string;
  description: string;
}> = [
  {
    key: "FEATURED_DISCOVERIES",
    label: "Featured Discoveries",
    description: "Editorially highlighted destinations on the homepage.",
  },
  {
    key: "TRENDING_EDITORIAL",
    label: "Editorial Spotlight (Curated — NOT measured traffic)",
    description:
      "Manual editorial picks displayed in the spotlight band. Never mislabeled as live popularity analytics.",
  },
  {
    key: "NEW_DISCOVERIES",
    label: "New Discoveries",
    description: "Manually ordered recently added highlights.",
  },
  {
    key: "CURATED_COLLECTIONS",
    label: "Curated Collection Placements",
    description: "Collections promoted on the homepage.",
  },
];

export interface EditorialManagerProps {
  bySection: Record<
    EditorialSectionKey,
    Array<{
      id: string;
      sectionKey: EditorialSectionKey;
      catalogItemId: string | null;
      collectionId: string | null;
      titleOverride: string | null;
      summaryOverride: string | null;
      isEditorialCuration: boolean;
      displayOrder: number;
      isActive: boolean;
      catalogTitle: string | null;
      collectionTitle: string | null;
    }>
  >;
  catalogOptions: Array<{ id: string; title: string; contentType: string; status: string }>;
  collectionOptions: Array<{ id: string; title: string; status: string }>;
}

export function EditorialManager({
  bySection,
  catalogOptions,
  collectionOptions,
}: EditorialManagerProps) {
  const router = useRouter();
  const { push } = useToast();

  const [sectionKey, setSectionKey] = useState<EditorialSectionKey>("FEATURED_DISCOVERIES");
  const [targetType, setTargetType] = useState<"catalog" | "collection">("catalog");
  const [targetId, setTargetId] = useState(catalogOptions[0]?.id ?? "");
  const [titleOverride, setTitleOverride] = useState("");
  const [summaryOverride, setSummaryOverride] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [busy, setBusy] = useState(false);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    if (!targetId) {
      push({ title: "Select a target", description: "Choose a catalog entry or collection.", variant: "error" });
      return;
    }
    setBusy(true);
    try {
      const res = await upsertEditorialPlacementAction({
        sectionKey,
        catalogItemId: targetType === "catalog" ? targetId : null,
        collectionId: targetType === "collection" ? targetId : null,
        titleOverride: titleOverride.trim() || null,
        summaryOverride: summaryOverride.trim() || null,
        isEditorialCuration: true,
        displayOrder: bySection[sectionKey].length,
        isActive,
      });
      if (!res.ok) {
        push({ title: "Placement failed", description: res.error, variant: "error" });
        return;
      }
      push({ title: "Placement added", description: res.message, variant: "success" });
      setTitleOverride("");
      setSummaryOverride("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function movePlacement(section: EditorialSectionKey, idx: number, delta: -1 | 1) {
    const list = bySection[section];
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    const ids = list.map((p) => p.id);
    const [moved] = ids.splice(idx, 1);
    if (!moved) return;
    ids.splice(targetIdx, 0, moved);

    setBusy(true);
    try {
      const res = await reorderEditorialPlacementsAction({
        sectionKey: section,
        orderedPlacementIds: ids,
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

  async function removePlacement(id: string) {
    setBusy(true);
    try {
      const res = await deleteEditorialPlacementAction({ id });
      if (!res.ok) {
        push({ title: "Remove failed", description: res.error, variant: "error" });
        return;
      }
      push({ title: "Removed", description: res.message, variant: "info" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  const options = targetType === "catalog" ? catalogOptions : collectionOptions;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
          Homepage Editorial Manager
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Configure curated homepage placements and section order.
        </p>
      </div>

      <div className="flex items-start gap-3 rounded-lg border border-accent-cyan/35 bg-accent-cyan-soft/40 px-4 py-3 text-xs leading-relaxed text-text-primary">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent-cyan" aria-hidden="true" />
        <p>
          <strong>Editorial Transparency Rule:</strong> All entries managed here
          are flagged <code className="font-mono">isEditorialCuration = true</code>.
          Never present curated picks as live visitor counts, ratings, or measured
          popularity metrics.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="h-fit p-5">
          <form onSubmit={handleAdd} className="space-y-3">
            <h2 className="font-display text-base font-semibold text-text-primary">
              Add Placement
            </h2>
            <Select
              label="Homepage section"
              value={sectionKey}
              onChange={(e) => setSectionKey(e.target.value as EditorialSectionKey)}
              options={SECTIONS.map((s) => ({ value: s.key, label: s.label }))}
            />
            <Select
              label="Target type"
              value={targetType}
              onChange={(e) => {
                const next = e.target.value as "catalog" | "collection";
                setTargetType(next);
                setTargetId(
                  next === "catalog"
                    ? (catalogOptions[0]?.id ?? "")
                    : (collectionOptions[0]?.id ?? ""),
                );
              }}
              options={[
                { value: "catalog", label: "Catalog Entry" },
                { value: "collection", label: "Collection" },
              ]}
            />
            <Select
              label={targetType === "catalog" ? "Catalog entry" : "Collection"}
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
              options={
                options.length > 0
                  ? options.map((opt) => ({ value: opt.id, label: opt.title }))
                  : [{ value: "", label: "No records available yet" }]
              }
            />
            <TextInput
              label="Title override (optional)"
              value={titleOverride}
              onChange={(e) => setTitleOverride(e.target.value)}
            />
            <TextInput
              label="Summary override (optional)"
              value={summaryOverride}
              onChange={(e) => setSummaryOverride(e.target.value)}
            />
            <Checkbox label="Active immediately" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            <PrimaryButton type="submit" className="w-full" isLoading={busy} disabled={!targetId} leftIcon={<Plus className="h-4 w-4" />}>
              Add placement
            </PrimaryButton>
          </form>
        </Card>

        <div className="space-y-4 lg:col-span-2">
          {SECTIONS.map((section) => {
            const list = bySection[section.key];
            return (
              <Card key={section.key} className="space-y-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-semibold text-text-primary">
                      {section.label}
                    </h3>
                    <p className="text-xs text-text-muted">{section.description}</p>
                  </div>
                  <Badge variant="gold">Editorial Curation</Badge>
                </div>

                {list.length === 0 ? (
                  <p className="rounded-md border border-dashed border-border px-3 py-4 text-center text-xs text-text-muted">
                    No placements configured in this section.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {list.map((row, idx) => (
                      <div
                        key={row.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border-subtle bg-bg-secondary px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-text-primary">
                            {idx + 1}.{" "}
                            {row.titleOverride ?? row.catalogTitle ?? row.collectionTitle ?? "Unknown target"}
                          </p>
                          <p className="font-mono text-[10px] text-text-muted">
                            {row.catalogItemId ? "Catalog Item" : "Collection"} ·{" "}
                            {row.isActive ? "Active" : "Paused"}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={busy || idx === 0}
                            aria-label="Move placement up"
                            onClick={() => movePlacement(section.key, idx, -1)}
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-border text-text-secondary hover:text-accent-cyan disabled:opacity-35"
                          >
                            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={busy || idx === list.length - 1}
                            aria-label="Move placement down"
                            onClick={() => movePlacement(section.key, idx, 1)}
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-border text-text-secondary hover:text-accent-cyan disabled:opacity-35"
                          >
                            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            aria-label="Delete placement"
                            onClick={() => removePlacement(row.id)}
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-border text-status-error hover:bg-status-error-soft"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
