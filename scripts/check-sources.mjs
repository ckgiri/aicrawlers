// Weekly check that the crawler list is still current. It reports:
// - names in the community ai.robots.txt list that nobody has reviewed yet
// - official IP-range files that stopped working
//
//   npm run check-sources                       print the report; exit code 1 if anything needs review
//   npm run check-sources -- --report out.md    also write the report to a file (used by the GitHub Action)
//   npm run check-sources -- --mark-reviewed    after reviewing: remember every current name as reviewed
//
// Names we deliberately leave out (generic tokens like "Spider" or "Scrapy", or crawlers that aren't
// AI) go in scripts/reviewed.json, so they are only reported once.
import { readFileSync, writeFileSync } from "node:fs";
import { aiCrawlers } from "../dist/index.js";

const SOURCE = "https://raw.githubusercontent.com/ai-robots-txt/ai.robots.txt/main/robots.json";
const REVIEWED = new URL("./reviewed.json", import.meta.url);
const args = process.argv.slice(2);
const reportFile = args.includes("--report") ? args[args.indexOf("--report") + 1] : undefined;

// "iaskspider/2.0" and "iaskspider" are the same crawler.
const norm = (name) => name.toLowerCase().replace(/\/[\d.]+$/, "").trim();
const strip = (md) => String(md ?? "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\s+/g, " ").trim();

const ours = new Set(aiCrawlers.flatMap((c) => [norm(c.name), ...(c.match ?? [])]));
const reviewed = new Set(JSON.parse(readFileSync(REVIEWED, "utf8")));

const res = await fetch(SOURCE, { signal: AbortSignal.timeout(30_000) });
if (!res.ok) throw new Error(`${SOURCE} returned ${res.status}`);
const source = await res.json();

const unseen = new Map();
for (const [name, info] of Object.entries(source)) {
  const key = norm(name);
  if (!ours.has(key) && !reviewed.has(key) && !unseen.has(key)) unseen.set(key, { name, info });
}

if (args.includes("--mark-reviewed")) {
  const all = new Set([...reviewed, ...unseen.keys()]);
  writeFileSync(REVIEWED, `${JSON.stringify([...all].sort(), null, 2)}\n`);
  console.log(`Marked ${unseen.size} new names as reviewed (${all.size} in all).`);
  process.exit(0);
}

const broken = [];
for (const c of aiCrawlers) {
  if (!c.ipRanges) continue;
  try {
    const r = await fetch(c.ipRanges, { signal: AbortSignal.timeout(20_000) });
    if (!r.ok) broken.push(`${c.name}: ${c.ipRanges} returned ${r.status}`);
    else if (!/\d+\.\d+\.\d+\.\d+\/\d+|[0-9a-f:]+\/\d+/i.test(await r.text())) broken.push(`${c.name}: ${c.ipRanges} has no IP ranges in it`);
  } catch (error) {
    broken.push(`${c.name}: ${c.ipRanges} failed (${error.message})`);
  }
}

const lines = [];
if (unseen.size) {
  lines.push(`## New in the ai.robots.txt list (${unseen.size})`, "");
  lines.push("For each one: add it to `src/crawlers.ts` with its purpose, or leave it out. Then run `npm run check-sources -- --mark-reviewed` and update `listUpdated`.", "");
  lines.push("| Name | Operator | Function | Description |", "|---|---|---|---|");
  for (const { name, info } of unseen.values()) {
    lines.push(`| \`${name}\` | ${strip(info.operator)} | ${strip(info.function)} | ${strip(info.description).slice(0, 200)} |`);
  }
  lines.push("", `Source: ${SOURCE}`, "");
}
if (broken.length) {
  lines.push(`## IP-range files that failed (${broken.length})`, "", ...broken.map((b) => `- ${b}`), "");
}

const report = lines.length ? lines.join("\n") : "The crawler list is up to date.\n";
console.log(report);
if (reportFile) writeFileSync(reportFile, report);
process.exitCode = lines.length ? 1 : 0;
