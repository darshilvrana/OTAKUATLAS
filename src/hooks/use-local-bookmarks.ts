"use client";

import { useCallback, useSyncExternalStore } from "react";

const BOOKMARKS_KEY = "otakuatlas-local-bookmarks-preview";
const EMPTY: readonly string[] = [];

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedParsed: readonly string[] = EMPTY;

function emit() {
  for (const listener of listeners) {
    listener();
  }
}

function readSnapshot(): readonly string[] {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = window.localStorage.getItem(BOOKMARKS_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY;
      return cachedParsed;
    }
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.every((item) => typeof item === "string")) {
      cachedParsed = parsed;
      return cachedParsed;
    }
  } catch {
    // Ignore storage read errors in restricted WebViews.
  }
  cachedParsed = EMPTY;
  return cachedParsed;
}

function writeIds(ids: readonly string[]) {
  try {
    const serialized = JSON.stringify(ids);
    window.localStorage.setItem(BOOKMARKS_KEY, serialized);
    cachedRaw = serialized;
    cachedParsed = ids;
  } catch {
    // Ignore write failures cleanly.
  }
  emit();
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  const onStorage = (event: StorageEvent) => {
    if (event.key === BOOKMARKS_KEY) {
      cachedRaw = null;
      callback();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

/**
 * Temporary browser-only local bookmark preview.
 * Does NOT sync across devices and does NOT require or simulate user accounts.
 */
export function useLocalBookmarks() {
  const savedIds = useSyncExternalStore(
    subscribe,
    readSnapshot,
    () => EMPTY,
  );

  const toggle = useCallback((id: string) => {
    const current = readSnapshot();
    const next = current.includes(id)
      ? current.filter((item) => item !== id)
      : [...current, id];
    writeIds(next);
  }, []);

  const clear = useCallback(() => {
    writeIds(EMPTY);
  }, []);

  const isSaved = useCallback(
    (id: string) => savedIds.includes(id),
    [savedIds],
  );

  return { savedIds, toggle, clear, isSaved };
}
