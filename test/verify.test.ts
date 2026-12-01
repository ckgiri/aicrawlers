import { beforeEach, describe, expect, it, vi } from "vitest";
import { canVerify, clearVerifyCache, verifyAiCrawler, type Resolver } from "../src/verify.js";

const GPTBOT = "Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)";
// PetalBot is checked by reverse DNS only (no official IP list).
const PETALBOT = "Mozilla/5.0 (compatible;PetalBot;+https://webmaster.petalsearch.com/site/petalbot)";

const ranges = { prefixes: [{ ipv4Prefix: "20.15.240.64/28" }, { ipv6Prefix: "2a03:b0c0::/32" }] };
const okFetch = vi.fn(async () => new Response(JSON.stringify(ranges), { headers: { "content-type": "application/octet-stream" } }));

function resolver(ptr: Record<string, string[] | Error>, a: Record<string, string[]>): Resolver {
  return {
    reverse: async (ip) => {
      const r = ptr[ip];
      if (r instanceof Error) throw r;
      return r ?? [];
    },
    lookup: async (host) => a[host] ?? [],
  };
}

beforeEach(() => {
  clearVerifyCache();
  okFetch.mockClear();
});

describe("verifyAiCrawler with IP ranges", () => {
  it("verifies an IP inside the published ranges", async () => {
    const v = await verifyAiCrawler({ userAgent: GPTBOT, ip: "20.15.240.70" }, { fetch: okFetch });
    expect(v).toMatchObject({ verified: true, method: "ip-ranges" });
    expect(v.crawler?.name).toBe("GPTBot");
    expect(okFetch).toHaveBeenCalledWith("https://openai.com/gptbot.json", expect.anything());
  });

  it("flags an IP outside them as fake", async () => {
    const v = await verifyAiCrawler({ userAgent: GPTBOT, ip: "203.0.113.9" }, { fetch: okFetch });
    expect(v).toMatchObject({ verified: false, method: "ip-ranges" });
    expect(v.reason).toContain("not in OpenAI's published ranges");
  });

  it("handles IPv6 and IPv4-mapped addresses", async () => {
    expect((await verifyAiCrawler({ userAgent: GPTBOT, ip: "2a03:b0c0:1::5" }, { fetch: okFetch })).verified).toBe(true);
    expect((await verifyAiCrawler({ userAgent: GPTBOT, ip: "::ffff:20.15.240.65" }, { fetch: okFetch })).verified).toBe(true);
  });

  it("downloads each list once and caches it", async () => {
    await verifyAiCrawler({ userAgent: GPTBOT, ip: "20.15.240.70" }, { fetch: okFetch });
    await verifyAiCrawler({ userAgent: GPTBOT, ip: "20.15.240.71" }, { fetch: okFetch });
    expect(okFetch).toHaveBeenCalledTimes(1);
  });

  it("can't tell when the download fails, and retries next time", async () => {
    const bad = vi.fn(async () => new Response("nope", { status: 500 }));
    const v = await verifyAiCrawler({ userAgent: GPTBOT, ip: "20.15.240.70" }, { fetch: bad });
    expect(v).toMatchObject({ verified: null, method: "ip-ranges" });
    await verifyAiCrawler({ userAgent: GPTBOT, ip: "20.15.240.70" }, { fetch: bad });
    expect(bad).toHaveBeenCalledTimes(2);
  });
});

describe("verifyAiCrawler with reverse DNS", () => {
  it("verifies when the name matches and resolves back", async () => {
    const r = resolver({ "17.58.101.1": ["petalbot-17-58-101-1.petalsearch.com."] }, { "petalbot-17-58-101-1.petalsearch.com": ["17.58.101.1"] });
    const v = await verifyAiCrawler({ userAgent: PETALBOT, ip: "17.58.101.1" }, { resolver: r });
    expect(v).toMatchObject({ verified: true, method: "rdns" });
  });

  it("flags a wrong hostname", async () => {
    const r = resolver({ "198.51.100.7": ["evil.example.com"] }, {});
    const v = await verifyAiCrawler({ userAgent: PETALBOT, ip: "198.51.100.7" }, { resolver: r });
    expect(v).toMatchObject({ verified: false });
    expect(v.reason).toContain("evil.example.com");
  });

  it("flags a hostname that doesn't resolve back", async () => {
    const r = resolver({ "198.51.100.7": ["fake.petalsearch.com"] }, { "fake.petalsearch.com": ["17.0.0.1"] });
    expect((await verifyAiCrawler({ userAgent: PETALBOT, ip: "198.51.100.7" }, { resolver: r })).verified).toBe(false);
  });

  it("flags an IP with no PTR record, but can't tell on other DNS errors", async () => {
    const missing = resolver({ "198.51.100.7": Object.assign(new Error("x"), { code: "ENOTFOUND" }) }, {});
    expect((await verifyAiCrawler({ userAgent: PETALBOT, ip: "198.51.100.7" }, { resolver: missing })).verified).toBe(false);
    const down = resolver({ "198.51.100.7": Object.assign(new Error("x"), { code: "ESERVFAIL" }) }, {});
    expect((await verifyAiCrawler({ userAgent: PETALBOT, ip: "198.51.100.7" }, { resolver: down })).verified).toBeNull();
  });
});

describe("verifyAiCrawler without a check", () => {
  it("can't tell for crawlers that publish nothing", async () => {
    const v = await verifyAiCrawler({ userAgent: "Mozilla/5.0 (compatible; ClaudeBot/1.0)", ip: "1.2.3.4" });
    expect(v).toMatchObject({ verified: null, method: null });
    expect(v.reason).toContain("doesn't publish a way to verify ClaudeBot");
  });

  it("ignores requests that aren't AI crawlers", async () => {
    expect(await verifyAiCrawler({ userAgent: "curl/8", ip: "1.2.3.4" })).toMatchObject({ crawler: undefined, verified: null, reason: "not an AI crawler" });
  });

  it("rejects things that aren't IPs", async () => {
    expect((await verifyAiCrawler({ userAgent: GPTBOT, ip: "localhost" })).reason).toContain("not an IP address");
  });
});

describe("canVerify", () => {
  it("knows which crawlers can be checked", () => {
    expect(canVerify("GPTBot")).toBe(true);
    expect(canVerify("applebot")).toBe(true);
    expect(canVerify("ClaudeBot")).toBe(false);
    expect(canVerify("nope")).toBe(false);
  });
});
