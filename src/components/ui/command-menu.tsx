"use client";

import {
  ArrowRight,
  Clock,
  Compass,
  Loader2,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { useBodyScrollLock, useDismiss, useFocusTrap } from "@/hooks/use-dismiss";
import { useRecentSearches } from "@/hooks/use-recent-searches";
import { PRIMARY_NAV_ITEMS } from "@/lib/config/navigation";
import { VARIANTS } from "@/lib/motion/config";
import type {
  SearchSuggestionCategory,
  SearchSuggestionItem,
  SearchSuggestionsPayload,
} from "@/lib/search/types";
import { cn } from "@/lib/utils/cn";
import { Badge } from "./feedback";

export interface CommandEntry {
  id: string;
  label: string;
  description: string;
  href?: string;
  group: string;
  onSelect?: () => void;
}

const DEFAULT_COMMANDS: readonly CommandEntry[] = [
  ...PRIMARY_NAV_ITEMS.map((item) => ({
    id: `nav-${item.href}`,
    label: item.label,
    description: item.description,
    href: item.href,
    group: "Navigation",
  })),
  {
    id: "nav-categories",
    label: "Categories",
    description: "All General (SFW) discovery categories",
    href: "/categories",
    group: "Directory",
  },
  {
    id: "nav-new",
    label: "New Discoveries",
    description: "Recently added and updated entries",
    href: "/new",
    group: "Directory",
  },
  {
    id: "nav-bookmarks",
    label: "Bookmarks",
    description: "Local browser bookmark preview",
    href: "/bookmarks",
    group: "Library",
  },
  {
    id: "nav-submit",
    label: "Submit a Discovery",
    description: "Preview submission form and URL validation rules",
    href: "/submit",
    group: "Community",
  },
  {
    id: "nav-about",
    label: "About OtakuAtlas",
    description: "Mission, values, and General SFW principles",
    href: "/about",
    group: "About",
  },
  {
    id: "auth-account",
    label: "Account Settings",
    description: "Manage your optional profile, password, and sessions",
    href: "/account",
    group: "Account",
  },
  {
    id: "auth-login",
    label: "Sign in",
    description: "Sign in to your optional OtakuAtlas account",
    href: "/login",
    group: "Account",
  },
  {
    id: "auth-register",
    label: "Create Account",
    description: "Register an optional General member account",
    href: "/register",
    group: "Account",
  },
];

function useDebouncedSuggestions(open: boolean, query: string) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<"database" | "preview" | "error">("preview");
  const [items, setItems] = useState<SearchSuggestionItem[]>([]);
  const [categories, setCategories] = useState<SearchSuggestionCategory[]>([]);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/search/suggest?q=${encodeURIComponent(query.trim())}`,
          { signal: controller.signal },
        );
        const data = (await res.json()) as SearchSuggestionsPayload;
        if (controller.signal.aborted) return;
        setSource(data.source);
        if (!res.ok || data.source === "error") {
          setError(data.error ?? "Search suggestions are temporarily unavailable.");
          setItems([]);
          setCategories([]);
        } else {
          setItems(data.items ?? []);
          setCategories(data.categories ?? []);
        }
      } catch (err) {
        if ((err as { name?: string })?.name === "AbortError") return;
        setError("Unable to reach search right now.");
        setItems([]);
        setCategories([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 180);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, query]);

  return { loading, error, source, items, categories };
}

export interface CommandMenuProps {
  open: boolean;
  onClose: () => void;
  extraCommands?: readonly CommandEntry[];
}

export function CommandMenu({
  open,
  onClose,
  extraCommands = [],
}: CommandMenuProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useBodyScrollLock(open);
  useDismiss(containerRef, open, onClose);
  useFocusTrap(containerRef, open, { initialFocusRef: inputRef });

  const suggestions = useDebouncedSuggestions(open && query.trim().length >= 2, query);

  const combined = useMemo(() => {
    const q = query.trim().toLowerCase();
    const all = [...DEFAULT_COMMANDS, ...extraCommands];
    const navMatches = q
      ? all.filter(
          (item) =>
            item.label.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q) ||
            item.group.toLowerCase().includes(q),
        )
      : all;

    const catalogMatches: CommandEntry[] =
      q.length >= 2
        ? suggestions.items.map((item) => ({
            id: `cat-${item.id}`,
            label: item.title,
            description: `${item.subtitle} · /${item.realm}`,
            href: item.href,
            group: suggestions.source === "database" ? "Catalog" : "Preview",
          }))
        : [];

    return [...navMatches, ...catalogMatches];
  }, [query, extraCommands, suggestions.items, suggestions.source]);

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (combined.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % combined.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + combined.length) % combined.length);
    } else if (event.key === "Enter") {
      const target = combined[activeIndex] ?? combined[0];
      if (!target) return;
      event.preventDefault();
      if (target.href) router.push(target.href);
      else target.onSelect?.();
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[var(--oa-z-modal)] flex items-start justify-center px-3 pt-[max(var(--oa-safe-top),1rem)] sm:px-4 sm:pt-[12vh]"
          role="presentation"
        >
          <motion.div
            variants={VARIANTS.fadeIn}
            initial="hidden"
            animate="visible"
            exit="exit"
            aria-hidden="true"
            className="absolute inset-0 bg-[var(--oa-surface-overlay)] backdrop-blur-sm"
          />
          <motion.div
            ref={containerRef}
            variants={VARIANTS.scaleIn}
            initial="hidden"
            animate="visible"
            exit="exit"
            role="dialog"
            aria-modal="true"
            aria-label="Command menu"
            className="relative z-10 flex max-h-[calc(100dvh-2rem)] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-border-strong bg-surface-card shadow-modal sm:max-h-[70dvh]"
          >
            <div className="flex items-center gap-3 border-b border-border-subtle px-4 py-3">
              <Search className="h-4 w-4 shrink-0 text-accent-cyan" aria-hidden="true" />
              <input
                ref={inputRef}
                type="search"
                role="combobox"
                aria-expanded={combined.length > 0}
                aria-controls="command-menu-list"
                aria-activedescendant={
                  combined[activeIndex] ? `cmd-opt-${combined[activeIndex].id}` : undefined
                }
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={handleKeyDown}
                placeholder="Jump to a destination or search catalog..."
                aria-label="Filter navigation commands and catalog"
                spellCheck={false}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                className="h-9 w-full bg-transparent text-base text-text-primary placeholder:text-text-muted focus:outline-none focus-visible:outline-none sm:text-sm"
              />
              {suggestions.loading && (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-accent-cyan" aria-hidden="true" />
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close command menu"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-muted hover:bg-surface-elevated hover:text-text-primary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-y-auto p-2">
              {combined.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-text-muted">
                  No matching navigation or catalog items for &ldquo;{query}&rdquo;.
                </div>
              ) : (
                <ul id="command-menu-list" role="listbox" className="space-y-1">
                  {combined.map((item, idx) => {
                    const selected = idx === activeIndex;
                    const content = (
                      <>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-surface-elevated text-text-secondary group-hover:border-accent-cyan/50 group-hover:text-accent-cyan">
                          <Compass className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-text-primary">
                            {item.label}
                          </span>
                          <span className="block truncate text-xs text-text-muted">
                            {item.description}
                          </span>
                        </span>
                        <Badge variant="neutral" className="hidden sm:inline-flex">
                          {item.group}
                        </Badge>
                        <ArrowRight
                          className="h-4 w-4 shrink-0 text-text-muted opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100"
                          aria-hidden="true"
                        />
                      </>
                    );

                    const itemClass = cn(
                      "group flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-surface-elevated",
                      selected && "bg-surface-elevated",
                    );

                    return (
                      <li
                        key={item.id}
                        id={`cmd-opt-${item.id}`}
                        role="option"
                        aria-selected={selected}
                      >
                        {item.href ? (
                          <Link href={item.href} onClick={onClose} className={itemClass}>
                            {content}
                          </Link>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              item.onSelect?.();
                              onClose();
                            }}
                            className={itemClass}
                          >
                            {content}
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-border-subtle bg-bg-secondary/60 px-4 py-2 text-[11px] text-text-muted">
              <span>Use ↑/↓ and Enter to navigate.</span>
              <kbd className="rounded border border-border bg-surface-card px-1.5 py-0.5 font-mono">
                ESC
              </kbd>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
}

const SUGGESTED_CATEGORIES = ["Anime", "Manga", "Novels", "Games", "RPG"];

/**
 * Global search overlay connected to `/api/search/suggest` with debounced
 * autocomplete, keyboard navigation, and local-only privacy-conscious history.
 */
export function SearchOverlay({ open, onClose }: SearchOverlayProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { recent, addSearch, removeSearch, clearSearches } = useRecentSearches();

  useBodyScrollLock(open);
  useDismiss(containerRef, open, onClose);
  useFocusTrap(containerRef, open, { initialFocusRef: inputRef });

  const { loading, error, source, items, categories } = useDebouncedSuggestions(
    open,
    query,
  );

  const navigateToSearch = (term: string) => {
    const trimmed = term.trim();
    if (trimmed) {
      addSearch(trimmed);
      router.push(`/explore?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/explore");
    }
    onClose();
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      if (items.length === 0) return;
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % items.length);
    } else if (event.key === "ArrowUp") {
      if (items.length === 0) return;
      event.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? items.length - 1 : prev - 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const picked = activeIndex >= 0 ? items[activeIndex] : undefined;
      if (picked) {
        addSearch(picked.title);
        router.push(picked.href);
        onClose();
      } else {
        navigateToSearch(query);
      }
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[var(--oa-z-modal)] flex items-start justify-center px-3 pt-[max(var(--oa-safe-top),1rem)] sm:px-4 sm:pt-[10vh]"
          role="presentation"
        >
          <motion.div
            variants={VARIANTS.fadeIn}
            initial="hidden"
            animate="visible"
            exit="exit"
            aria-hidden="true"
            className="absolute inset-0 bg-[var(--oa-surface-overlay)] backdrop-blur-md"
          />
          <motion.div
            ref={containerRef}
            variants={VARIANTS.scaleIn}
            initial="hidden"
            animate="visible"
            exit="exit"
            role="dialog"
            aria-modal="true"
            aria-label="Search OtakuAtlas"
            className="relative z-10 flex max-h-[calc(100dvh-2rem)] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-border-strong bg-surface-card shadow-modal sm:max-h-[82dvh]"
          >
            <div className="flex items-center gap-3 border-b border-border-subtle px-5 py-4">
              <Search className="h-5 w-5 shrink-0 text-accent-cyan" aria-hidden="true" />
              <input
                ref={inputRef}
                type="search"
                role="combobox"
                aria-expanded={items.length > 0}
                aria-controls="global-search-suggestions"
                aria-activedescendant={
                  activeIndex >= 0 && items[activeIndex]
                    ? `search-sug-${items[activeIndex].id}`
                    : undefined
                }
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(-1);
                }}
                onKeyDown={handleKeyDown}
                placeholder="Search legitimate platforms, games, and worlds..."
                aria-label="Search OtakuAtlas directory"
                spellCheck={false}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                className="h-9 w-full bg-transparent text-base text-text-primary placeholder:text-text-muted focus:outline-none focus-visible:outline-none"
              />
              {loading && (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-accent-cyan" aria-hidden="true" />
              )}
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setActiveIndex(-1);
                  }}
                  aria-label="Clear search query"
                  className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-muted hover:bg-surface-elevated hover:text-text-primary"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close search overlay"
                className="cursor-pointer rounded-md border border-border bg-bg-secondary px-2 py-1 font-mono text-xs text-text-muted transition hover:border-border-strong hover:text-text-primary"
              >
                ESC
              </button>
            </div>

            <div className="space-y-5 overflow-y-auto px-5 py-5">
              {/* Source badge */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 font-mono text-[11px] tracking-[0.14em] text-text-muted uppercase">
                  <Sparkles className="h-3.5 w-3.5 text-brand-secondary" aria-hidden="true" />
                  {source === "database"
                    ? "Live Catalog Search"
                    : source === "error"
                      ? "Search Unavailable"
                      : "Verified Directory Search"}
                </p>
                <button
                  type="button"
                  onClick={() => navigateToSearch(query)}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-accent-cyan hover:underline"
                >
                  {query.trim() ? `View all results for "${query.trim()}"` : "Open Explore search"}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              {/* Quick chips */}
              {!query.trim() && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {SUGGESTED_CATEGORIES.map((category) => (
                      <button
                        key={category}
                        type="button"
                        onClick={() => setQuery(category)}
                        className="cursor-pointer rounded-full border border-border bg-surface-elevated px-3.5 py-1.5 text-xs font-medium text-text-secondary transition hover:border-accent-cyan/60 hover:text-accent-cyan active:scale-[0.97]"
                      >
                        {category}
                      </button>
                    ))}
                  </div>

                  {recent.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.12em] text-text-muted uppercase">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          Recent Local Searches
                        </p>
                        <button
                          type="button"
                          onClick={clearSearches}
                          className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-text-muted hover:text-status-error"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          Clear
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {recent.map((term) => (
                          <span
                            key={term}
                            className="inline-flex items-center gap-1 rounded-full border border-border bg-bg-secondary pl-3 pr-1.5 py-1 text-xs text-text-secondary"
                          >
                            <button
                              type="button"
                              onClick={() => navigateToSearch(term)}
                              className="cursor-pointer hover:text-text-primary"
                            >
                              {term}
                            </button>
                            <button
                              type="button"
                              onClick={() => removeSearch(term)}
                              aria-label={`Remove recent search ${term}`}
                              className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-text-muted hover:bg-surface-elevated hover:text-text-primary"
                            >
                              <X className="h-3 w-3" aria-hidden="true" />
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Error / Empty / Suggestions */}
              {error ? (
                <div
                  role="alert"
                  className="rounded-lg border border-status-error/35 bg-status-error-soft px-4 py-4 text-center text-xs text-status-error"
                >
                  {error}
                </div>
              ) : (
                <>
                  {categories.length > 0 && (
                    <div className="space-y-2">
                      <p className="font-mono text-[10px] tracking-[0.12em] text-text-muted uppercase">
                        Matching Categories
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {categories.map((cat) => (
                          <Link
                            key={cat.id}
                            href={cat.href}
                            onClick={onClose}
                            className="inline-flex items-center gap-1 rounded-full border border-accent-cyan/35 bg-accent-cyan-soft px-3 py-1 text-xs font-medium text-accent-cyan hover:underline"
                          >
                            {cat.title}
                            <ArrowRight className="h-3 w-3" aria-hidden="true" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {items.length > 0 ? (
                    <div className="space-y-2">
                      <p className="font-mono text-[10px] tracking-[0.12em] text-text-muted uppercase">
                        {source === "database" ? "Catalog Matches" : "Preview Matches"}
                      </p>
                      <ul
                        id="global-search-suggestions"
                        role="listbox"
                        className="space-y-1"
                      >
                        {items.map((item, idx) => {
                          const selected = idx === activeIndex;
                          return (
                            <li
                              key={item.id}
                              id={`search-sug-${item.id}`}
                              role="option"
                              aria-selected={selected}
                            >
                              <Link
                                href={item.href}
                                onClick={() => {
                                  addSearch(item.title);
                                  onClose();
                                }}
                                className={cn(
                                  "flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors hover:bg-surface-elevated",
                                  selected && "bg-surface-elevated",
                                )}
                              >
                                <span className="min-w-0">
                                  <span className="block truncate font-medium text-text-primary">
                                    {item.title}
                                  </span>
                                  <span className="block truncate text-xs text-text-muted">
                                    {item.subtitle}
                                  </span>
                                </span>
                                <Badge variant="neutral" className="shrink-0 uppercase">
                                  {item.realm}
                                </Badge>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ) : !loading && query.trim() ? (
                    <div className="rounded-lg border border-dashed border-border bg-bg-secondary/60 px-4 py-6 text-center">
                      <p className="text-sm font-medium text-text-primary">
                        No matches found for &ldquo;{query.trim()}&rdquo;
                      </p>
                      <p className="mt-1 text-xs text-text-muted">
                        Try a shorter keyword or browse all categories on Explore.
                      </p>
                    </div>
                  ) : null}
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
