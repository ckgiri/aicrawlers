#!/usr/bin/env node
import {
  aiCrawlers,
  apacheRules,
  caddyRules,
  cloudflareExpressions,
  getAiCrawler,
  listUpdated,
  nextProxy,
  nginxMap,
  purposes,
  robotsTxt,
  version,
  type Purpose,
  type RuleOptions,
} from "./index.js";
import { verifyAiCrawler } from "./verify.js";

const GENERATORS: Record<string, (options: RuleOptions) => string> = {
  robots: robotsTxt,
  nginx: nginxMap,
  apache: apacheRules,
  caddy: caddyRules,
  cloudflare: (options) => {
    const rules = cloudflareExpressions(options);
    if (rules.length <= 1) return `${rules[0] ?? ""}\n`;
    return rules.map((r, i) => `# Rule ${i + 1} of ${rules.length}: create a custom rule with this expression and the Block action\n${r}\n`).join("\n");
  },
  next: nextProxy,
};

const HELP = `aicrawlers ${version}: known AI crawlers, and rules to block them
${aiCrawlers.length} crawlers, list updated ${listUpdated}

Usage
  aicrawlers check "<user agent>"        Is it an AI crawler? (exit code 0 yes, 1 no)
  aicrawlers verify <ip> "<user agent>"  Is it really that crawler? (0 real, 1 fake, 3 can't tell)
  aicrawlers list [--json]               Every known AI crawler

Blocking rules (take the rule options below)
  aicrawlers robots       robots.txt
  aicrawlers nginx        nginx map
  aicrawlers apache       Apache / .htaccess (mod_rewrite)
  aicrawlers caddy        Caddyfile
  aicrawlers cloudflare   Cloudflare WAF custom rule expression
  aicrawlers next         Next.js proxy.ts / middleware.ts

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
  npx aicrawlers nginx --block all --allow OAI-SearchBot,PerplexityBot
  npx aicrawlers check "Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)"
  npx aicrawlers verify 20.15.240.64 "GPTBot/1.2"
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
} else if (command === "verify") {
  const [ip, ...ua] = rest;
  if (!ip || !ua.length) fail("verify needs an IP and a user agent");
  void verifyAiCrawler({ ip, userAgent: ua.join(" ") }).then((v) => {
    if (flags.json) process.stdout.write(`${JSON.stringify(v, null, 2)}\n`);
    else {
      const verdict = v.verified === true ? "Real" : v.verified === false ? "FAKE" : "Can't tell";
      process.stdout.write(`${verdict}${v.crawler ? ` ${v.crawler.name}` : ""}: ${v.reason}\n`);
    }
    process.exitCode = v.verified === true ? 0 : v.verified === false ? 1 : 3;
  });
} else if (GENERATORS[command]) {
  const options = ruleOptions(flags);
  const out = GENERATORS[command](options);
  process.stdout.write(out);
} else {
  fail(`unknown command "${command}"`);
}
