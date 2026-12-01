#!/usr/bin/env node
import { aiCrawlers, getAiCrawler, nginxMap, purposes, robotsTxt, version, type Purpose, type RuleOptions } from "./index.js";

const HELP = `aicrawlers ${version}: known AI crawlers, and rules to block them

Usage
  aicrawlers check "<user agent>"     Is it an AI crawler? (exit code 0 yes, 1 no)
  aicrawlers list [--json]            Every known AI crawler
  aicrawlers robots [rule options]    robots.txt rules
  aicrawlers nginx [rule options]     nginx map for blocking on the server

Rule options
  --block <purposes>   training, search, user, other, or all (default: training)
  --allow <names>      Crawlers to leave out, e.g. OAI-SearchBot,PerplexityBot

Options
  --purpose <purposes> list/check: only these purposes
  --json               Output JSON
  -h, --help           Show this help
  -v, --version        Show the version

Examples
  npx aicrawlers robots --block training >> robots.txt
  npx aicrawlers check "Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)"
`;

function fail(message: string): never {
  process.stderr.write(`aicrawlers: ${message}\nRun "aicrawlers --help" for usage.\n`);
  process.exit(2);
}

function parseArgs(argv: string[]) {
  const positional: string[] = [];
  const flags: Record<string, string | true> = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg === "-h") flags.help = true;
    else if (arg === "-v") flags.version = true;
    else if (arg.startsWith("--")) {
      const [key, inline] = arg.slice(2).split("=", 2) as [string, string | undefined];
      if (key === "json" || key === "help" || key === "version") flags[key] = true;
      else if (inline !== undefined) flags[key] = inline;
      else if (i + 1 < argv.length) flags[key] = argv[++i]!;
      else fail(`--${key} needs a value`);
    } else positional.push(arg);
  }
  return { positional, flags };
}

const list = (value: string | true | undefined) =>
  typeof value === "string" ? value.split(",").map((s) => s.trim()).filter(Boolean) : undefined;

function purposeList(value: string | true | undefined): Purpose[] | undefined {
  const items = list(value);
  if (!items) return undefined;
  for (const p of items) if (!(purposes as readonly string[]).includes(p)) fail(`unknown purpose "${p}". Use: ${purposes.join(", ")}`);
  return items as Purpose[];
}

function ruleOptions(flags: Record<string, string | true>): RuleOptions {
  const block = flags.block === "all" ? "all" : purposeList(flags.block);
  return { block, allow: list(flags.allow) };
}

const { positional, flags } = parseArgs(process.argv.slice(2));
const [command, ...rest] = positional;

if (flags.version) {
  process.stdout.write(`${version}\n`);
} else if (flags.help || !command) {
  process.stdout.write(HELP);
} else if (command === "check") {
  const ua = rest.join(" ");
  if (!ua) fail("check needs a user agent");
  const crawler = getAiCrawler(ua, { purpose: purposeList(flags.purpose) });
  if (flags.json) process.stdout.write(`${JSON.stringify(crawler ?? null, null, 2)}\n`);
  else process.stdout.write(crawler ? `AI crawler: ${crawler.name} (${crawler.operator}, ${crawler.purpose})\n` : "Not a known AI crawler\n");
  process.exitCode = crawler ? 0 : 1;
} else if (command === "list") {
  const only = purposeList(flags.purpose);
  const rows = aiCrawlers.filter((c) => !only || only.includes(c.purpose));
  if (flags.json) process.stdout.write(`${JSON.stringify(rows, null, 2)}\n`);
  else {
    const w = Math.max(...rows.map((c) => c.name.length));
    const o = Math.max(...rows.map((c) => c.operator.length));
    for (const c of rows) {
      const note = c.robotsOnly ? "  (robots.txt only)" : "";
      process.stdout.write(`${c.name.padEnd(w)}  ${c.operator.padEnd(o)}  ${c.purpose}${note}\n`);
    }
  }
} else if (command === "robots") {
  process.stdout.write(robotsTxt(ruleOptions(flags)));
} else if (command === "nginx") {
  process.stdout.write(nginxMap(ruleOptions(flags)));
} else {
  fail(`unknown command "${command}"`);
}
