"use client";

import { ArrowRight } from "lucide-react";
import { motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { GhostButton } from "@/components/ui/button";
import { Badge } from "@/components/ui/feedback";
import { Dialog } from "@/components/ui/overlay";
import { DIRECTORY_COLLECTIONS } from "@/lib/data/directory";
import { MOTION_DURATION, MOTION_EASE, MOTION_SPRING } from "@/lib/motion/config";
import { cn } from "@/lib/utils/cn";
import type { DirectoryCollection, DiscoveryRealm } from "@/types/directory";
import { EditorialCollectionCard } from "./discovery-cards";

type FilterRealm = "all" | DiscoveryRealm;

const REALMS: Array<{ id: FilterRealm; label: string }> = [
  { id: "all", label: "All Collections" },
  { id: "anime", label: "Anime" },
  { id: "manga", label: "Manga" },
  { id: "novels", label: "Novels" },
  { id: "games", label: "Games" },
  { id: "community", label: "Communities" },
];

export function CollectionsGallery({
  collections = DIRECTORY_COLLECTIONS,
}: {
  collections?: readonly DirectoryCollection[];
} = {}) {
  const [realm, setRealm] = useState<FilterRealm>("all");
  const [selected, setSelected] = useState<DirectoryCollection | null>(null);

  const visible =
    realm === "all"
      ? collections
      : collections.filter((c) => c.realm === realm);

  return (
    <div className="space-y-8">
      <div
        role="group"
        aria-label="Filter collection concepts by realm"
        className="flex flex-wrap gap-2"
      >
        {REALMS.map((r) => {
          const active = realm === r.id;
          return (
            <button
              key={r.id}
              type="button"
              aria-pressed={active}
              onClick={() => setRealm(r.id)}
              className={cn(
                "relative min-h-[44px] cursor-pointer rounded-full border px-4 text-xs font-medium transition-colors sm:text-sm md:min-h-[38px]",
                active
                  ? "border-transparent text-text-on-brand"
                  : "border-border bg-surface-card text-text-secondary hover:border-border-strong hover:text-text-primary",
              )}
            >
              {active && (
                <motion.span
                  layoutId="collections-realm-pill"
                  transition={MOTION_SPRING.snappy}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-brand-primary shadow-subtle"
                />
              )}
              <span className="relative z-10">{r.label}</span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {visible.map((col, idx) => (
          <motion.div
            key={`${realm}-${col.id}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: MOTION_DURATION.standard,
              delay: Math.min(idx * 0.04, 0.24),
              ease: MOTION_EASE.emphasized,
            }}
            className="h-full"
          >
            <EditorialCollectionCard
              collection={col}
              onSelect={setSelected}
            />
          </motion.div>
        ))}
      </div>

      <Dialog
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected?.title ?? "Collection Preview"}
        description={
          selected
            ? `${selected.category} · Editorial concept preview (no verified rankings or authors claimed)`
            : undefined
        }
        size="lg"
        footer={
          selected && (
            <>
              <GhostButton onClick={() => setSelected(null)}>Close</GhostButton>
              <Link
                href={selected.targetHref}
                onClick={() => setSelected(null)}
                className="inline-flex h-10 items-center gap-1.5 rounded-md bg-brand-primary px-4 text-sm font-medium text-text-on-brand hover:bg-brand-primary-hover"
              >
                Explore Realm
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </>
          )
        }
      >
        {selected && (
          <div className="space-y-4">
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg border border-border bg-bg-secondary">
              <Image
                src={selected.coverImage}
                alt={selected.coverAlt}
                fill
                unoptimized
                sizes="(max-width: 768px) 100vw, 640px"
                className="object-cover"
              />
            </div>
            <p className="text-sm leading-relaxed text-text-secondary">
              {selected.description}
            </p>
            <div className="flex flex-wrap gap-2">
              {selected.focusTags.map((tag) => (
                <Badge key={tag} variant="cyan">
                  {tag}
                </Badge>
              ))}
            </div>
            <p className="rounded-lg border border-dashed border-border bg-bg-secondary/60 px-3.5 py-3 text-xs text-text-muted">
              Entry count and editorial curation tools will connect once the
              collections database table ships in a later phase.
            </p>
          </div>
        )}
      </Dialog>
    </div>
  );
}
