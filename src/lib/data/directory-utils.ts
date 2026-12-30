import type { DirectoryListing } from "@/types/directory";

/**
 * Pure client-safe helper extracted from `src/lib/data/directory.ts` so client
 * components do not pull the full canonical JSON dataset into browser bundles.
 */
export function getUniqueOptions(
  items: readonly DirectoryListing[],
  picker: (item: DirectoryListing) => readonly string[] | string | undefined,
): string[] {
  const set = new Set<string>();
  for (const item of items) {
    const val = picker(item);
    if (!val) continue;
    if (typeof val === "string") {
      set.add(val);
    } else {
      for (const v of val) set.add(v);
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}
