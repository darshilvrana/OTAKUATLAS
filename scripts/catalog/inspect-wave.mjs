import fs from "node:fs";

const file = process.argv[2] ?? "data/catalog/manifests/wave4-verification.json";
const data = JSON.parse(fs.readFileSync(file, "utf8"));

console.log(`=== ${file} (${data.total} total) ===`);
console.log("Summary:", JSON.stringify(data.summary));

const dead = data.results.filter((r) => r.operationalStatus === "DEAD_OR_PARKED");
const redirects = data.results.filter((r) => {
  if (!r.finalUrl || r.operationalStatus !== "LIVE_VERIFIED") return false;
  try {
    const h1 = new URL(r.url).hostname.replace(/^www\./, "").toLowerCase();
    const h2 = new URL(r.finalUrl).hostname.replace(/^www\./, "").toLowerCase();
    return h1 !== h2;
  } catch {
    return false;
  }
});
const errs = data.results.filter((r) => r.operationalStatus === "MANUAL_VERIFICATION_REQUIRED" && r.httpStatus === null);
const challenges = data.results.filter((r) => r.operationalStatus === "MANUAL_VERIFICATION_REQUIRED" && r.httpStatus !== null);

console.log(`\nDEAD_OR_PARKED (${dead.length}):`);
for (const r of dead) console.log(`  - ${r.name}: ${r.url} (${r.note})`);

console.log(`\nCross-host redirects (${redirects.length}):`);
for (const r of redirects) console.log(`  - ${r.name}: ${r.url} -> ${r.finalUrl}`);

console.log(`\nTimeouts/Fetch errors (${errs.length}):`);
for (const r of errs) console.log(`  - ${r.name}: ${r.url} (${r.note})`);

console.log(`\nHTTP 403/429/Challenge (${challenges.length}):`);
console.log("  " + challenges.map((r) => `${r.name}(${r.httpStatus})`).join(", "));

console.log(`\nLIVE_VERIFIED (${data.results.filter((r) => r.operationalStatus === "LIVE_VERIFIED").length}):`);
for (const r of data.results.filter((r) => r.operationalStatus === "LIVE_VERIFIED")) {
  console.log(`  ✓ ${r.name} | ${r.url} | ${r.title.slice(0, 60)}`);
}
