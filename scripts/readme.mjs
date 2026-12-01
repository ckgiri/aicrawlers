// Writes the table of crawlers into README.md between the "crawlers" markers.
//   npm run readme                 update README.md
//   node scripts/readme.mjs FILE   update another file (the isaibot README uses the same table)
import { readFileSync, writeFileSync } from "node:fs";
import { aiCrawlers, listUpdated } from "../dist/index.js";
import { canVerify } from "../dist/verify.js";

const file = process.argv[2] ?? new URL("../README.md", import.meta.url);
const START = "<!-- crawlers:start -->";
const END = "<!-- crawlers:end -->";

const PURPOSE = { training: "AI training", search: "AI search", user: "User fetch", other: "Other AI" };

const rows = [...aiCrawlers]
  .sort((a, b) => a.operator.localeCompare(b.operator) || a.name.localeCompare(b.name))
  .map((c) => {
    const notes = [c.robotsOnly ? "robots.txt only" : "", canVerify(c) ? (c.ipRanges ? "verifiable (IP ranges)" : "verifiable (reverse DNS)") : ""].filter(Boolean).join(", ");
    return `| ${c.name} | ${c.operator} | ${PURPOSE[c.purpose]} | ${notes} |`;
  });

const table = [
  START,
  `**${aiCrawlers.length} AI crawlers**, list updated ${listUpdated}.`,
  "",
  "| User-Agent | Operator | Purpose | Notes |",
  "|---|---|---|---|",
  ...rows,
  END,
].join("\n");

const text = readFileSync(file, "utf8");
const start = text.indexOf(START);
const end = text.indexOf(END);
if (start === -1 || end === -1) throw new Error(`No ${START} … ${END} markers in ${file}`);
writeFileSync(file, text.slice(0, start) + table + text.slice(end + END.length));
console.log(`Wrote ${aiCrawlers.length} crawlers to ${file}`);
