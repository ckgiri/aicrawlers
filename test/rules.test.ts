import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { aiCrawlers, apacheRules, caddyRules, cloudflareExpression, cloudflareExpressions, listUpdated, nextProxy } from "../src/index.js";

const AI = [
  "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)",
  "CCBot/2.0 (https://commoncrawl.org/faq/)",
  "Mozilla/5.0 (compatible; Kangaroo Bot/1.0)",
];
const NOT_AI = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
  "NotGPTBotAtAll/1.0",
];

describe("apacheRules", () => {
  const conf = apacheRules({ block: "all" });

  it("writes a mod_rewrite block", () => {
    expect(conf).toContain("<IfModule mod_rewrite.c>");
    expect(conf).toMatch(/RewriteCond %\{HTTP_USER_AGENT\} \S+ \[NC\]/);
    expect(conf).toContain("RewriteRule ^ - [F,L]");
  });

  it("has a regex without spaces that matches like aiCrawlerPattern", () => {
    const source = /RewriteCond %\{HTTP_USER_AGENT\} (\S+) \[NC\]/.exec(conf)![1]!;
    const re = new RegExp(source, "i");
    for (const ua of AI) expect(re.test(ua), ua).toBe(true);
    for (const ua of NOT_AI) expect(re.test(ua), ua).toBe(false);
  });

  it("writes only the header when nothing is blocked", () => {
    expect(apacheRules({ block: [] })).not.toContain("Rewrite");
  });
});

describe("caddyRules", () => {
  it("writes a header_regexp matcher without lookbehind (Go RE2)", () => {
    const conf = caddyRules({ block: "all" });
    const source = /header_regexp User-Agent "\(\?i\)(.*)"/.exec(conf)![1]!;
    expect(source).not.toContain("(?<");
    const re = new RegExp(source, "i");
    for (const ua of AI) expect(re.test(ua), ua).toBe(true);
    for (const ua of NOT_AI) expect(re.test(ua), ua).toBe(false);
    expect(conf).toContain("respond @aicrawlers 403");
  });
});

describe("cloudflareExpression", () => {
  it("joins lowercase contains checks", () => {
    const expr = cloudflareExpression({ block: ["training"] });
    expect(expr).toContain('(lower(http.user_agent) contains "gptbot")');
    expect(expr).toContain(" or ");
    expect(expr).not.toContain("oai-searchbot");
    expect(expr).not.toContain("google-extended");
  });

  it("fits Cloudflare's 4096-character limit for the default rules", () => {
    expect(cloudflareExpression().length).toBeLessThanOrEqual(4096);
    expect(cloudflareExpressions()).toEqual([cloudflareExpression()]);
  });

  it("splits long rules without losing any check", () => {
    const parts = cloudflareExpressions({ block: "all" });
    expect(parts.length).toBeGreaterThan(1);
    for (const p of parts) expect(p.length).toBeLessThanOrEqual(4096);
    expect(parts.join(" or ")).toBe(cloudflareExpression({ block: "all" }));
  });
});

describe("nextProxy", () => {
  it("writes a proxy that uses the package", () => {
    const code = nextProxy({ block: ["training"], allow: ["GPTBot"] });
    expect(code).toContain('import { isAiCrawler } from "aicrawlers";');
    expect(code).toContain('{ purpose: ["training"], allow: ["GPTBot"] }');
    expect(code).toContain("export function proxy(request: NextRequest)");
  });

  it("passes no options when blocking everything", () => {
    expect(nextProxy({ block: "all" })).toContain('isAiCrawler(request.headers.get("user-agent"))');
  });
});

describe("README", () => {
  const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");

  it("lists every crawler (run npm run readme)", () => {
    for (const c of aiCrawlers) expect(readme, c.name).toContain(`| ${c.name} |`);
    expect(readme).toContain(`list updated ${listUpdated}`);
  });
});
