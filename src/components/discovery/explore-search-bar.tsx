"use client";

import { ArrowRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useRecentSearches } from "@/hooks/use-recent-searches";
import type { SearchSuggestionsPayload } from "@/lib/search/types";
import { SearchInput } from "@/components/ui/input";

/**
 * Hero search bar on `/explore` wired to `/api/search/suggest` for live
 * debounced autocomplete and submitting full queries into URL state on `/explore`.
 */
export function ExploreSearchBar({ initialQuery = "" }: { initialQuery?: string }) {
  const router = useRouter();
  const { addSearch } = useRecentSearches();
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<SearchSuggestionsPayload | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/search/suggest?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal },
        );
        const data = (await res.json()) as SearchSuggestionsPayload;
        if (!controller.signal.aborted) {
          setSuggestions(data);
        }
      } catch (err) {
        if ((err as { name?: string })?.name !== "AbortError") {
          setSuggestions(null);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 200);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      addSearch(trimmed);
      router.push(`/explore?q=${encodeURIComponent(trimmed)}#results`);
    } else {
      router.push("/explore#results");
    }
  }

  const showDropdown = query.trim().length >= 2 && suggestions !== null;

  return (
    <div className="w-full max-w-xl space-y-3 pt-1">
      <form onSubmit={handleSubmit} className="w-full">
        <SearchInput
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (e.target.value.trim().length < 2) setSuggestions(null);
          }}
          onClear={() => {
            setQuery("");
            setSuggestions(null);
          }}
          placeholder="Search anime, manga, novels, games, or categories..."
          aria-label="Search the OtakuAtlas directory"
          className="h-12 bg-surface-card/90 backdrop-blur-md"
        />
      </form>

      {loading && query.trim().length >= 2 && (
        <div className="flex items-center gap-2 text-xs text-text-muted">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-accent-cyan" aria-hidden="true" />
          <span>Searching directory...</span>
        </div>
      )}

      {showDropdown && suggestions && (
        <div className="oa-glass rounded-xl border border-border-strong p-4 shadow-floating">
          {suggestions.source === "error" ? (
            <p className="text-xs text-status-error">
              {suggestions.error ?? "Search suggestions are temporarily unavailable."}
            </p>
          ) : suggestions.categories.length === 0 && suggestions.items.length === 0 ? (
            <p className="text-xs text-text-muted">
              No matches for &ldquo;{query.trim()}&rdquo;. Press Enter to browse full results.
            </p>
          ) : (
            <div className="space-y-3">
              {suggestions.categories.length > 0 && (
                <div>
                  <p className="mb-1.5 font-mono text-[10px] tracking-[0.12em] text-text-muted uppercase">
                    Matching Categories
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {suggestions.categories.map((c) => (
                      <Link
                        key={c.id}
                        href={c.href}
                        className="inline-flex items-center gap-1 rounded-full border border-accent-cyan/35 bg-accent-cyan-soft px-3 py-1 text-xs font-medium text-accent-cyan hover:underline"
                      >
                        {c.title}
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              {suggestions.items.length > 0 && (
                <div>
                  <p className="mb-1.5 font-mono text-[10px] tracking-[0.12em] text-text-muted uppercase">
                    {suggestions.source === "database"
                      ? "Published Entries"
                      : "Verified Directory"}
                  </p>
                  <ul className="space-y-1">
                    {suggestions.items.map((item) => (
                      <li key={item.id}>
                        <Link
                          href={item.href}
                          onClick={() => addSearch(item.title)}
                          className="flex items-center justify-between rounded-md px-2 py-1.5 text-xs text-text-secondary transition hover:bg-surface-elevated hover:text-text-primary"
                        >
                          <span className="truncate font-medium">{item.title}</span>
                          <span className="ml-2 shrink-0 font-mono text-[10px] text-text-muted uppercase">
                            /{item.realm}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
