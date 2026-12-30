"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Tabs } from "@/components/ui/overlay";
import type { DirectoryListing } from "@/types/directory";
import { DirectoryListingCard } from "./discovery-cards";

export interface MangaFormatTabData {
  id: string;
  label: string;
  note: string;
  href: string;
  totalCount: number;
  items: readonly DirectoryListing[];
}

export function MangaFormatTabs({
  tabs,
}: {
  tabs: readonly MangaFormatTabData[];
}) {
  return (
    <Tabs
      items={tabs.map((fmt) => ({
        id: fmt.id,
        label: `${fmt.label} (${fmt.totalCount})`,
        content: (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-text-secondary">{fmt.note}</p>
              {fmt.totalCount > fmt.items.length && (
                <Link
                  href={fmt.href}
                  className="inline-flex items-center gap-1 text-xs font-medium text-accent-cyan hover:underline"
                >
                  Browse all {fmt.totalCount}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {fmt.items.map((item) => (
                <DirectoryListingCard key={item.id} item={item} />
              ))}
            </div>
          </div>
        ),
      }))}
    />
  );
}
