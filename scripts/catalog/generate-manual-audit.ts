/**
 * Phase 14 Manual-Verification Review Ledger Generator
 *
 * Tracks exact outcomes for all 72 Phase 13 entries flagged
 * `MANUAL_VERIFICATION_REQUIRED`, comparing Phase 13's baseline against
 * Phase 14 live re-verification (Waves 4–7).
 */

import fs from "node:fs";
import path from "node:path";
import type { CatalogSourceEntry } from "../../src/lib/catalog/schema";

const ROOT = process.cwd();

const PHASE13_MANUAL_SLUGS = [
  "crunchyroll", "laftel", "animation-digital-network", "myanimelist",
  "anime-planet", "kitsu", "simkl", "anidb", "vgmdb", "animeclick",
  "nautiljon", "myfigurecollection", "love-live-official", "kodansha-usa",
  "shonen-jump-plus", "sunday-webry", "dark-horse-digital", "royal-road",
  "scribble-hub", "webnovel", "honeyfeed", "fictionpress", "fanfiction-net",
  "inkitt", "hameln", "rakuten-kobo", "overdrive", "bookshop-org",
  "librarything", "hardcover", "epic-games-store", "green-man-gaming",
  "fanatical", "kuro-games", "cygames", "nikke-en", "infinity-nikki",
  "nihon-falcom", "sega", "albion-online", "minecraft", "newgrounds",
  "lichess", "gartic-phone", "idea-factory-intl", "frontwing", "prototype-jp",
  "devolver-digital", "indie-db", "fandom", "comic-vine",
  "league-of-comic-geeks", "neogaf", "gamefaqs", "prydwen", "bulbapedia",
  "liquipedia", "nexus-mods", "curseforge", "gematsu", "artstation", "cara",
  "behance", "toyhouse", "booth-pm", "igdb", "steamdb", "pcgamingwiki",
  "trakt", "letterboxd", "boardgamegeek", "ars-technica",
];

function main() {
  const entries = JSON.parse(
    fs.readFileSync(path.join(ROOT, "data/catalog/sources/entries.json"), "utf8"),
  ) as CatalogSourceEntry[];
  const verif = JSON.parse(
    fs.readFileSync(path.join(ROOT, "data/catalog/manifests/verification-results.json"), "utf8"),
  ) as {
    results: Array<{
      url: string;
      httpStatus: number | null;
      server: string;
      isChallenge: boolean;
      operationalStatus: string;
      note: string;
      checkedAt: string;
    }>;
  };

  const entryBySlug = new Map(entries.map((e) => [e.slug, e]));
  const verifByKey = new Map<string, (typeof verif.results)[number]>();
  for (const r of verif.results) {
    const k = r.url.toLowerCase().replace(/^https?:\/\/(www\.)?/, "").replace(/\/+$/, "");
    verifByKey.set(k, r);
  }

  const outcomes = PHASE13_MANUAL_SLUGS.map((slug) => {
    const e = entryBySlug.get(slug);
    if (!e) {
      return {
        slug,
        phase14Outcome: "DEFUNCT",
        note: "Removed from published entries.",
      };
    }
    const k = e.officialUrl.toLowerCase().replace(/^https?:\/\/(www\.)?/, "").replace(/\/+$/, "");
    const v = verifByKey.get(k);

    const outcome =
      e.operationalStatus === "LIVE_VERIFIED"
        ? "VERIFIED"
        : "TEMPORARILY_UNAVAILABLE";

    return {
      slug,
      name: e.name,
      officialUrl: e.officialUrl,
      phase13Status: "MANUAL_VERIFICATION_REQUIRED",
      phase14Outcome: outcome,
      httpStatus: v?.httpStatus ?? null,
      server: v?.server ?? "",
      isChallenge: v?.isChallenge ?? false,
      note:
        outcome === "VERIFIED"
          ? `Promoted to LIVE_VERIFIED on Phase 14 re-probe (${e.verificationNote ?? ""})`
          : v?.note || `HTTP ${v?.httpStatus ?? "error"} — automated request blocked/timed out (not bypassed).`,
      checkedAt: v?.checkedAt ?? e.lastVerifiedAt,
    };
  });

  const summary = outcomes.reduce<Record<string, number>>((acc, o) => {
    acc[o.phase14Outcome] = (acc[o.phase14Outcome] ?? 0) + 1;
    return acc;
  }, {});

  const outPath = path.join(ROOT, "data/catalog/manifests/manual-verification-audit.json");
  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        phase13BaselineCount: PHASE13_MANUAL_SLUGS.length,
        summary,
        outcomes,
      },
      null,
      2,
    ),
    "utf8",
  );
  console.log("[manual-audit] Summary:", JSON.stringify(summary));
}

main();
