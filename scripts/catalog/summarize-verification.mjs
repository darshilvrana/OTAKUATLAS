import fs from "node:fs";

const file = process.argv[2] ?? "data/catalog/manifests/wave1-verification.json";
const d = JSON.parse(fs.readFileSync(file, "utf8"));
console.log(`=== ${file} ===`);
console.log("Total:", d.total, "Summary:", JSON.stringify(d.summary));

const dead = d.results.filter((r) => r.operationalStatus === "DEAD_OR_PARKED");
console.log(`\n--- DEAD_OR_PARKED (${dead.length}) ---`);
for (const r of dead) {
  console.log(`  ${r.name} | ${r.url} | status=${r.httpStatus} | note=${r.note}`);
}

const manual = d.results.filter((r) => r.operationalStatus === "MANUAL_VERIFICATION_REQUIRED");
console.log(`\n--- MANUAL_VERIFICATION_REQUIRED (${manual.length}) ---`);
for (const r of manual) {
  console.log(`  ${r.name} | ${r.url} | status=${r.httpStatus} | chal=${r.isChallenge} | note=${r.note}`);
}

const liveRedirected = d.results.filter((r) => {
  if (r.operationalStatus !== "LIVE_VERIFIED" || !r.finalUrl) return false;
  try {
    const h1 = new URL(r.url).hostname.replace(/^www\./, "");
    const h2 = new URL(r.finalUrl).hostname.replace(/^www\./, "");
    return h1 !== h2;
  } catch {
    return false;
  }
});
console.log(`\n--- LIVE_VERIFIED WITH CROSS-HOST REDIRECT (${liveRedirected.length}) ---`);
for (const r of liveRedirected) {
  console.log(`  ${r.name} | ${r.url} -> ${r.finalUrl} | title=${r.title.slice(0, 60)}`);
}

const emptyTitle = d.results.filter((r) => r.operationalStatus === "LIVE_VERIFIED" && !r.title);
console.log(`\n--- LIVE_VERIFIED WITH EMPTY TITLE (${emptyTitle.length}) ---`);
for (const r of emptyTitle) {
  console.log(`  ${r.name} | ${r.finalUrl}`);
}
