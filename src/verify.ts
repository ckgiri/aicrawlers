import { inRanges, parseCidr, parseIp, type Cidr } from "./cidr.js";
import { aiCrawlers, getAiCrawler, type AiCrawler } from "./match.js";

export interface Resolver {
  /** Hostnames for an IP (PTR records). */
  reverse(ip: string): Promise<string[]>;
  /** IP addresses for a hostname. */
  lookup(hostname: string): Promise<string[]>;
}

export interface VerifyOptions {
  /** fetch used to download IP ranges. Default: the global fetch. */
  fetch?: typeof fetch;
  /** DNS resolver for reverse-DNS checks. Default: node:dns. Pass one where node:dns is missing. */
  resolver?: Resolver;
  /** How long downloaded IP ranges are kept in memory, in milliseconds. Default: 24 hours. */
  cacheTtl?: number;
  /** Give up on a download or DNS lookup after this many milliseconds. Default: 10 000. */
  timeout?: number;
}

export interface Verification {
  /** The crawler the User-Agent claims to be, or `undefined` when it isn't an AI crawler. */
  crawler: Readonly<AiCrawler> | undefined;
  /**
   * - `true`: the IP belongs to the crawler's operator
   * - `false`: it doesn't, so the User-Agent is fake
   * - `null`: can't tell (not an AI crawler, no published way to check, or a network error)
   */
  verified: boolean | null;
  /** How it was checked. */
  method: "ip-ranges" | "rdns" | null;
  /** A short explanation, for logs. */
  reason: string;
}

/** Whether `verifyAiCrawler` can check this crawler: it publishes IP ranges or reverse-DNS hostnames. */
export function canVerify(crawler: AiCrawler | string): boolean {
  const c = typeof crawler === "string" ? aiCrawlers.find((x) => x.name.toLowerCase() === crawler.toLowerCase()) : crawler;
  return Boolean(c && (c.ipRanges || c.rdns?.length));
}

const DAY = 86_400_000;
const rangeCache = new Map<string, { at: number; ranges: Promise<Cidr[] | undefined> }>();

/** Forget downloaded IP ranges, so the next check downloads them again. */
export function clearVerifyCache(): void {
  rangeCache.clear();
}

/** Every CIDR string in an operator's JSON file, whatever its exact shape. */
function cidrsFromJson(data: unknown): Cidr[] {
  const out: Cidr[] = [];
  const walk = (v: unknown) => {
    if (typeof v === "string") {
      if (v.includes("/")) {
        const c = parseCidr(v);
        if (c) out.push(c);
      }
    } else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  walk(data);
  return out;
}

async function download(url: string, options: VerifyOptions): Promise<Cidr[] | undefined> {
  try {
    const res = await (options.fetch ?? fetch)(url, { signal: AbortSignal.timeout(options.timeout ?? 10_000) });
    if (!res.ok) return undefined;
    // Some operators serve these as application/octet-stream, so parse the text.
    const ranges = cidrsFromJson(JSON.parse(await res.text()));
    return ranges.length ? ranges : undefined;
  } catch {
    return undefined;
  }
}

function loadRanges(url: string, options: VerifyOptions): Promise<Cidr[] | undefined> {
  const ttl = options.cacheTtl ?? DAY;
  const hit = rangeCache.get(url);
  if (hit && Date.now() - hit.at < ttl) return hit.ranges;
  const ranges = download(url, options).then((r) => {
    if (!r) rangeCache.delete(url); // don't keep failures
    return r;
  });
  rangeCache.set(url, { at: Date.now(), ranges });
  return ranges;
}

async function nodeResolver(): Promise<Resolver | undefined> {
  try {
    const dns = await import("node:dns/promises");
    return {
      reverse: (ip) => dns.reverse(ip),
      lookup: async (host) => (await dns.lookup(host, { all: true })).map((r) => r.address),
    };
  } catch {
    return undefined;
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Object.assign(new Error("timeout"), { code: "ETIMEOUT" })), ms);
    promise.then(
      (v) => (clearTimeout(timer), resolve(v)),
      (e) => (clearTimeout(timer), reject(e)),
    );
  });
}

const same = (a: string, b: string) => {
  const x = parseIp(a);
  const y = parseIp(b);
  return x !== null && y !== null && x.v6 === y.v6 && x.value === y.value;
};

async function checkDns(ip: string, suffixes: readonly string[], options: VerifyOptions): Promise<{ verified: boolean | null; reason: string }> {
  const resolver = options.resolver ?? (await nodeResolver());
  if (!resolver) return { verified: null, reason: "no DNS resolver here: pass options.resolver" };
  const ms = options.timeout ?? 10_000;
  let hosts: string[];
  try {
    hosts = await withTimeout(resolver.reverse(ip), ms);
  } catch (error) {
    // No PTR record at all means it isn't the operator's crawler; other failures are inconclusive.
    const code = (error as { code?: string }).code;
    return code === "ENOTFOUND" || code === "ENODATA"
      ? { verified: false, reason: `${ip} has no reverse DNS name` }
      : { verified: null, reason: `reverse DNS lookup failed (${code ?? "error"})` };
  }
  const host = hosts
    .map((h) => h.toLowerCase().replace(/\.$/, ""))
    .find((h) => suffixes.some((s) => h === s || h.endsWith(`.${s}`)));
  if (!host) return { verified: false, reason: `${ip} resolves to ${hosts[0] ?? "nothing"}, not ${suffixes.join(" or ")}` };
  try {
    const addresses = await withTimeout(resolver.lookup(host), ms);
    return addresses.some((a) => same(a, ip))
      ? { verified: true, reason: `${ip} is ${host}, which resolves back to it` }
      : { verified: false, reason: `${host} doesn't resolve back to ${ip}` };
  } catch (error) {
    return { verified: null, reason: `forward DNS lookup failed (${(error as { code?: string }).code ?? "error"})` };
  }
}

/**
 * Checks whether a request that claims to be an AI crawler really comes from it, using the
 * operator's published IP ranges or reverse DNS.
 *
 * ```js
 * import { verifyAiCrawler } from "aicrawlers/verify";
 *
 * const { crawler, verified } = await verifyAiCrawler({ userAgent: req.get("user-agent"), ip: req.ip });
 * if (crawler && verified === false) return res.status(403).end(); // a fake GPTBot
 * ```
 *
 * IP ranges are downloaded once and kept in memory for a day.
 */
export async function verifyAiCrawler(
  request: { userAgent: string | null | undefined; ip: string },
  options: VerifyOptions = {},
): Promise<Verification> {
  const crawler = getAiCrawler(request.userAgent);
  if (!crawler) return { crawler, verified: null, method: null, reason: "not an AI crawler" };
  const ip = request.ip.trim().replace(/^\[|\]$/g, "");
  if (!parseIp(ip)) return { crawler, verified: null, method: null, reason: `"${request.ip}" is not an IP address` };

  if (crawler.ipRanges) {
    const ranges = await loadRanges(crawler.ipRanges, options);
    if (!ranges) return { crawler, verified: null, method: "ip-ranges", reason: `couldn't download ${crawler.ipRanges}` };
    const ok = inRanges(ip, ranges);
    return {
      crawler,
      verified: ok,
      method: "ip-ranges",
      reason: ok ? `${ip} is in ${crawler.operator}'s published ranges for ${crawler.name}` : `${ip} is not in ${crawler.operator}'s published ranges for ${crawler.name}`,
    };
  }

  if (crawler.rdns?.length) {
    const result = await checkDns(ip, crawler.rdns, options);
    return { crawler, method: "rdns", ...result };
  }

  return { crawler, verified: null, method: null, reason: `${crawler.operator} doesn't publish a way to verify ${crawler.name}` };
}
