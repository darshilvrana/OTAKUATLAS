"use client";

import { Search } from "lucide-react";
import { IconButton } from "@/components/ui/button";

export interface SearchTriggerProps {
  onClick: () => void;
}

export function SearchTrigger({ onClick }: SearchTriggerProps) {
  return (
    <>
      {/* Compact icon trigger below xl so 8 desktop nav items breathe cleanly */}
      <IconButton
        label="Open search"
        icon={<Search className="h-[18px] w-[18px]" />}
        variant="ghost"
        onClick={onClick}
        className="xl:hidden"
      />

      {/* Full search pill on large desktop screens */}
      <button
        type="button"
        onClick={onClick}
        aria-label="Open search (Control+K)"
        className="hidden h-9 min-w-[180px] cursor-pointer items-center justify-between gap-3 rounded-full border border-border bg-surface-card/85 px-3.5 text-xs text-text-muted transition-all duration-150 hover:border-accent-cyan/60 hover:text-text-primary xl:inline-flex"
      >
        <span className="inline-flex items-center gap-2 truncate">
          <Search
            className="h-3.5 w-3.5 shrink-0 text-accent-cyan"
            aria-hidden="true"
          />
          <span className="truncate">Search worlds...</span>
        </span>
        <kbd className="rounded border border-border bg-bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-text-muted">
          ⌘K
        </kbd>
      </button>
    </>
  );
}
