"use client";

import { ArrowRight, Bookmark, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { OutlineButton } from "@/components/ui/button";
import { useLocalBookmarks } from "@/hooks/use-local-bookmarks";
import { MOTION_DURATION, MOTION_EASE } from "@/lib/motion/config";
import type { DirectoryListing } from "@/types/directory";
import { DirectoryListingCard, PreviewNoticeBanner } from "./discovery-cards";

export function BookmarksWorkspace() {
  const { savedIds, clear } = useLocalBookmarks();
  const [loaded, setLoaded] = useState<{
    key: string;
    items: DirectoryListing[];
  }>({ key: "", items: [] });

  const idsKey = savedIds.join(",");

  useEffect(() => {
    if (!idsKey) return;

    const controller = new AbortController();
    fetch(`/api/catalog/lookup?ids=${encodeURIComponent(idsKey)}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : { items: [] }))
      .then((data: { items?: DirectoryListing[] }) => {
        if (!controller.signal.aborted) {
          setLoaded({
            key: idsKey,
            items: Array.isArray(data.items) ? data.items : [],
          });
        }
      })
      .catch((err: unknown) => {
        if (
          !controller.signal.aborted &&
          (err as { name?: string })?.name !== "AbortError"
        ) {
          setLoaded({ key: idsKey, items: [] });
        }
      });

    return () => controller.abort();
  }, [idsKey]);

  const savedItems = idsKey
    ? loaded.items.filter((item) => savedIds.includes(item.id))
    : [];
  const isLoading = Boolean(idsKey) && loaded.key !== idsKey && savedItems.length === 0;

  return (
    <div className="space-y-8">
      <PreviewNoticeBanner message="Local browser storage only prior to Neon PostgreSQL connection. Saved destinations live strictly in this browser's localStorage and do NOT sync across devices until accounts are enabled." />

      <AnimatePresence mode="wait">
        {savedIds.length === 0 ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: MOTION_DURATION.standard, ease: MOTION_EASE.emphasized }}
            className="flex flex-col items-center rounded-2xl border border-dashed border-border-strong bg-bg-secondary/60 px-6 py-14 text-center"
          >
            <div className="relative h-44 w-72 max-w-full">
              <Image
                src="/images/bookmarks-empty.svg"
                alt="Floating starlight bookmark emblem representing empty saved discoveries"
                fill
                unoptimized
                className="object-contain"
              />
            </div>
            <h2 className="mt-4 font-display text-2xl font-semibold text-text-primary">
              No saved worlds yet
            </h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-text-secondary">
              Tap the bookmark icon on any verified destination across Anime,
              Manga, Novels, Games, Communities, or Tools to save it locally in
              this browser. Optional accounts will unlock cross-device sync once
              PostgreSQL is connected.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/explore"
                className="inline-flex h-11 min-h-[44px] items-center gap-2 rounded-lg bg-brand-primary px-6 text-sm font-medium text-text-on-brand shadow-glow-indigo hover:bg-brand-primary-hover"
              >
                Return to Explore
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/categories"
                className="inline-flex h-11 min-h-[44px] items-center rounded-lg border border-border-strong bg-surface-card px-5 text-sm font-medium text-text-primary hover:border-accent-cyan/60 hover:text-accent-cyan"
              >
                Browse Categories
              </Link>
            </div>
          </motion.div>
        ) : isLoading ? (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: MOTION_DURATION.micro }}
            className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
            aria-busy="true"
            aria-label="Loading saved destinations"
          >
            {savedIds.slice(0, 6).map((id) => (
              <div
                key={id}
                className="h-56 animate-pulse rounded-xl border border-border-subtle bg-surface-card/60"
              />
            ))}
          </motion.div>
        ) : (
          <motion.div
            key="saved"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: MOTION_DURATION.micro }}
            className="space-y-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
              <p className="inline-flex items-center gap-2 text-sm font-medium text-text-primary">
                <Bookmark className="h-4 w-4 text-accent-mint" aria-hidden="true" />
                <span className="oa-tabular">{savedItems.length}</span> locally
                saved {savedItems.length === 1 ? "destination" : "destinations"}
              </p>
              <OutlineButton
                size="sm"
                leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                onClick={clear}
              >
                Clear Local Preview
              </OutlineButton>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence>
                {savedItems.map((item) => (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: MOTION_DURATION.micro, ease: MOTION_EASE.standard }}
                  >
                    <DirectoryListingCard item={item} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
