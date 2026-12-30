"use client";

import { useCallback, useEffect, useState } from "react";
import { normalizeSearchQuery } from "@/lib/search/params";

const STORAGE_KEY = "otakuatlas-recent-searches";
const MAX_RECENT = 6;

function readRecent(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((v): v is string => typeof v === "string")
      .map((v) => normalizeSearchQuery(v))
      .filter(Boolean)
      .slice(0, MAX_RECENT);
  } catch {
    return [];
  }
}

/**
 * Privacy-conscious local-only recent searches (stored strictly in the user's
 * browser, never transmitted to the server or tied to an account).
 */
export function useRecentSearches() {
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setRecent(readRecent());
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const addSearch = useCallback((rawQuery: string) => {
    const normalized = normalizeSearchQuery(rawQuery);
    if (normalized.length < 2) return;
    setRecent((prev) => {
      const next = [
        normalized,
        ...prev.filter((item) => item.toLowerCase() !== normalized.toLowerCase()),
      ].slice(0, MAX_RECENT);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota / privacy mode failures cleanly.
      }
      return next;
    });
  }, []);

  const removeSearch = useCallback((term: string) => {
    setRecent((prev) => {
      const next = prev.filter((item) => item !== term);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore cleanly.
      }
      return next;
    });
  }, []);

  const clearSearches = useCallback(() => {
    setRecent([]);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore cleanly.
    }
  }, []);

  return { recent, addSearch, removeSearch, clearSearches };
}
