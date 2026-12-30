import fs from "node:fs";
import path from "node:path";
import type { CatalogSourceEntry } from "../../src/lib/catalog/schema";

const ROOT = process.cwd();
const entries = JSON.parse(fs.readFileSync(path.join(ROOT, "data/catalog/sources/entries.json"), "utf8")) as CatalogSourceEntry[];
const verif = JSON.parse(fs.readFileSync(path.join(ROOT, "data/catalog/manifests/verification-results.json"), "utf8")) as {
  results: Array<{ url: string; httpStatus: number | null; note: string; server: string }>;
};
const verifMap = new Map<string, (typeof verif.results)[number]>();
for (const r of verif.results) {
  verifMap.set(r.url.toLowerCase().replace(/^https?:\/\/(www\.)?/, "").replace(/\/+$/, ""), r);
}

console.log("=== 8 ERR/TIMEOUT MANUAL ENTRIES ===");
for (const slug of ["kuro-games", "nikke-en", "infinity-nikki", "nihon-falcom", "minecraft", "idea-factory-intl", "frontwing", "prototype-jp"]) {
  const e = entries.find((x) => x.slug === slug);
  if (!e) continue;
  const k = e.officialUrl.toLowerCase().replace(/^https?:\/\/(www\.)?/, "").replace(/\/+$/, "");
  const v = verifMap.get(k);
  console.log(`  ${slug}: ${e.officialUrl} -> status=${v?.httpStatus} server=${v?.server} note=${v?.note}`);
}

console.log("\n=== EXISTING SLUGS BY REALM ===");
for (const realm of ["anime", "manga", "novels", "games", "community", "tools"]) {
  const list = entries.filter((e) => e.realm === realm).map((e) => e.slug);
  console.log(`\n[${realm}] (${list.length}): ${list.join(", ")}`);
}
