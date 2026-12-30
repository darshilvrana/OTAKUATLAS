import fs from "node:fs";

const files = [
  "data/catalog/manifests/wave1-verification.json",
  "data/catalog/manifests/wave2-verification.json",
  "data/catalog/manifests/wave3-verification.json",
  "data/catalog/manifests/wave4-verification.json",
  "data/catalog/manifests/wave5-verification.json",
  "data/catalog/manifests/wave6-verification.json",
  "data/catalog/manifests/wave7-verification.json",
];

const seen = new Map();
for (const f of files) {
  const data = JSON.parse(fs.readFileSync(f, "utf8"));
  for (const r of data.results) {
    const key = r.url.toLowerCase().replace(/^https?:\/\/(www\.)?/, "").replace(/\/+$/, "");
    if (!seen.has(key) || seen.get(key).operationalStatus !== "LIVE_VERIFIED") {
      seen.set(key, { ...r, wave: f.match(/wave\d/)?.[0] ?? "w" });
    }
  }
}

const all = [...seen.values()];
const byStatus = all.reduce((acc, r) => {
  acc[r.operationalStatus] = (acc[r.operationalStatus] ?? 0) + 1;
  return acc;
}, {});

fs.writeFileSync(
  "data/catalog/manifests/verification-results.json",
  JSON.stringify({ generatedAt: new Date().toISOString(), totalUniqueChecked: all.length, summary: byStatus, results: all }, null, 2),
  "utf8",
);

console.log("Merged unique URLs checked:", all.length, JSON.stringify(byStatus));
