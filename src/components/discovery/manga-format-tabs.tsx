"use client";

import { Tabs } from "@/components/ui/overlay";
import { getListingsByRealm } from "@/lib/data/directory";
import { DirectoryListingCard } from "./discovery-cards";

const FORMAT_TABS = [
  { id: "Manga", label: "Manga", note: "Japanese serialized chapters & official volume storefronts." },
  { id: "Manhwa", label: "Manhwa", note: "Korean full-color vertical-scroll webtoon platforms." },
  { id: "Manhua", label: "Manhua", note: "Licensed Chinese comic catalogs with official translations." },
  { id: "Digital Comics", label: "Digital Comics", note: "Cross-publisher anthology & comic library stores." },
  { id: "Graphic Novels", label: "Graphic Novels", note: "Long-form illustrated editions suited for e-readers and tablets." },
] as const;

export function MangaFormatTabs() {
  const mangaItems = getListingsByRealm("manga");

  return (
    <Tabs
      items={FORMAT_TABS.map((fmt) => {
        const matches = mangaItems.filter((item) => item.subcategory === fmt.id);
        return {
          id: fmt.id,
          label: fmt.label,
          content: (
            <div className="space-y-4">
              <p className="text-sm text-text-secondary">{fmt.note}</p>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {matches.map((item) => (
                  <DirectoryListingCard key={item.id} item={item} />
                ))}
              </div>
            </div>
          ),
        };
      })}
    />
  );
}
