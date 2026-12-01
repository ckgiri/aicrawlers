import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { aiCrawlerPattern, aiCrawlers, blockedCrawlers, getAiCrawler, isAiBot, isAiCrawler, nginxMap, robotsTxt } from "../src/index.js";

// Real User-Agent strings, as the operators document them.
const REAL: Record<string, string> = {
  GPTBot: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)",
  "OAI-SearchBot": "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot",
  "ChatGPT-User": "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot",
  ClaudeBot: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)",
  "Claude-User": "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-User/1.0; +Claude-User@anthropic.com)",
  PerplexityBot: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)",
  Applebot: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.1.1 Safari/605.1.15 (Applebot/0.1; +http://www.apple.com/go/applebot)",
  Bytespider: "Mozilla/5.0 (Linux; Android 5.0) AppleWebKit/537.36 (KHTML, like Gecko) Mobile Safari/537.36 (compatible; Bytespider; spider-feedback@bytedance.com)",
  CCBot: "CCBot/2.0 (https://commoncrawl.org/faq/)",
  "Meta-ExternalAgent": "meta-externalagent/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)",
  Amazonbot: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_10_1) AppleWebKit/600.2.5 (KHTML, like Gecko) Version/8.0.2 Safari/600.2.5 (Amazonbot/0.1; +https://developer.amazon.com/support/amazonbot)",
  "Ai2Bot-Dolma": "Mozilla/5.0 (compatible) Ai2Bot-Dolma (+https://www.allenai.org/crawler)",
  "Kangaroo Bot": "Mozilla/5.0 (compatible; Kangaroo Bot/1.0)",
  "ChatGPT Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 ChatGPT Agent",
  DeepSeekBot: "Mozilla/5.0 (compatible; DeepSeekBot/1.0; +https://www.deepseek.com/bot)",
  "GoogleOther-Image": "GoogleOther-Image/1.0",
  YandexAdditional: "Mozilla/5.0 (compatible; YandexAdditionalBot/3.0; +http://yandex.com/bots)",
  omgili: "omgilibot/0.4 +http://omgili.com",
};

const HUMANS_AND_OTHER_BOTS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
  "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
  "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
  "curl/8.5.0",
  "NotGPTBotAtAll/1.0",
  "MyCCBotClone",
];

describe("getAiCrawler", () => {
  for (const [name, ua] of Object.entries(REAL)) {
    it(`finds ${name}`, () => expect(getAiCrawler(ua)?.name).toBe(name));
  }

  for (const ua of HUMANS_AND_OTHER_BOTS) {
    it(`ignores ${ua.slice(0, 40)}`, () => expect(getAiCrawler(ua)).toBeUndefined());
  }

  it("ignores empty input", () => {
    expect(getAiCrawler("")).toBeUndefined();
    expect(getAiCrawler(null)).toBeUndefined();
    expect(getAiCrawler(undefined)).toBeUndefined();
  });

  it("is case-insensitive", () => expect(getAiCrawler("gptbot/1.0")?.name).toBe("GPTBot"));

  it("prefers the longer token", () => {
    expect(getAiCrawler("Ai2Bot-Dolma")?.name).toBe("Ai2Bot-Dolma");
    expect(getAiCrawler("AI2Bot/1.0")?.name).toBe("AI2Bot");
    expect(getAiCrawler("Claude-SearchBot/1.0")?.name).toBe("Claude-SearchBot");
  });

  it("filters by purpose", () => {
    expect(getAiCrawler(REAL.GPTBot, { purpose: "training" })?.name).toBe("GPTBot");
    expect(getAiCrawler(REAL.GPTBot, { purpose: "search" })).toBeUndefined();
    expect(getAiCrawler(REAL["OAI-SearchBot"], { purpose: ["search", "user"] })?.name).toBe("OAI-SearchBot");
  });

  it("skips allowed crawlers", () => {
    expect(getAiCrawler(REAL["OAI-SearchBot"], { allow: ["oai-searchbot"] })).toBeUndefined();
    expect(getAiCrawler(REAL.GPTBot, { allow: ["OAI-SearchBot"] })?.name).toBe("GPTBot");
  });

  it("rejects unknown purposes", () => {
    expect(() => getAiCrawler(REAL.GPTBot, { purpose: "nope" as never })).toThrow(/Unknown purpose/);
  });

  it("never matches robots.txt-only tokens", () => {
    expect(getAiCrawler("Google-Extended")).toBeUndefined();
    expect(getAiCrawler("Applebot-Extended")?.name).toBe("Applebot");
  });
});

describe("isAiCrawler", () => {
  it("answers yes or no", () => {
    expect(isAiCrawler(REAL.ClaudeBot)).toBe(true);
    expect(isAiCrawler(HUMANS_AND_OTHER_BOTS[0])).toBe(false);
    expect(isAiBot).toBe(isAiCrawler);
  });
});

describe("aiCrawlers", () => {
  it("has unique names", () => {
    const names = aiCrawlers.map((c) => c.name.toLowerCase());
    expect(new Set(names).size).toBe(names.length);
  });

  it("is frozen", () => {
    expect(Object.isFrozen(aiCrawlers)).toBe(true);
    expect(Object.isFrozen(aiCrawlers[0])).toBe(true);
  });

  it("matches every crawler that sends a User-Agent", () => {
    for (const c of aiCrawlers) if (!c.robotsOnly) expect(aiCrawlerPattern.test(`x ${c.name}/1.0`), c.name).toBe(true);
  });
});

describe("robotsTxt", () => {
  it("blocks training by default, including robots.txt-only tokens", () => {
    const txt = robotsTxt();
    expect(txt).toContain("# Blocked: training");
    expect(txt).toContain("User-agent: GPTBot\n");
    expect(txt).toContain("User-agent: Google-Extended\n");
    expect(txt).not.toContain("OAI-SearchBot");
    expect(txt.endsWith("Disallow: /\n")).toBe(true);
  });

  it("blocks all, with exceptions", () => {
    const txt = robotsTxt({ block: "all", allow: ["oai-searchbot"] });
    expect(txt).toContain("User-agent: PerplexityBot");
    expect(txt).not.toContain("User-agent: OAI-SearchBot");
    expect(txt).toContain("Allowed anyway: oai-searchbot");
  });

  it("writes no rules when nothing is blocked", () => {
    expect(robotsTxt({ block: [] })).not.toContain("Disallow");
  });

  it("agrees with blockedCrawlers", () => {
    const blocked = blockedCrawlers({ block: ["user"] });
    expect(blocked.length).toBeGreaterThan(5);
    expect(blocked.every((c) => c.purpose === "user")).toBe(true);
    expect(blocked.map((c) => c.name)).toContain("ChatGPT-User");
  });
});

describe("nginxMap", () => {
  it("builds a map with one case-insensitive rule", () => {
    const conf = nginxMap({ block: ["training"] });
    expect(conf).toContain("map $http_user_agent $ai_crawler {");
    expect(conf).toContain("default 0;");
    expect(conf).toMatch(/"~\*.*gptbot.*" 1;/);
    expect(conf).toContain("kangaroo\\sbot");
    expect(conf).not.toContain("google-extended");
  });

  it("uses a regex that behaves like aiCrawlerPattern", () => {
    const source = /"~\*(.*)" 1;/.exec(nginxMap({ block: "all" }))![1]!;
    const re = new RegExp(source, "i");
    for (const ua of Object.values(REAL)) expect(re.test(ua), ua).toBe(true);
    for (const ua of HUMANS_AND_OTHER_BOTS) expect(re.test(ua), ua).toBe(false);
  });
});

describe("cli", () => {
  const run = (...args: string[]) => {
    try {
      return { out: execFileSync("node", ["dist/cli.js", ...args], { encoding: "utf8" }), code: 0 };
    } catch (e) {
      const err = e as { stdout: string; status: number };
      return { out: err.stdout, code: err.status };
    }
  };

  it("checks a user agent", () => {
    expect(run("check", REAL.GPTBot!)).toEqual({ out: "AI crawler: GPTBot (OpenAI, training)\n", code: 0 });
    expect(run("check", "curl/8").code).toBe(1);
  });

  it("prints robots rules", () => {
    expect(run("robots", "--block", "all", "--allow", "OAI-SearchBot").out).toContain("User-agent: ClaudeBot");
  });

  it("rejects bad purposes", () => expect(run("robots", "--block", "nope").code).toBe(2));
});
