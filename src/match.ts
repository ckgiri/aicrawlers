import { aiCrawlers, isPurpose, listUpdated, purposes, type AiCrawler, type Purpose } from "./crawlers.js";

export { aiCrawlers, listUpdated, purposes, type AiCrawler, type Purpose };

declare const __VERSION__: string;
/** Version of this package. */
export const version: string = typeof __VERSION__ === "string" ? __VERSION__ : "0.0.0-dev";

export const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Lowercase User-Agent tokens of a crawler: its name, plus any extra `match` strings. */
export const tokensOf = (c: AiCrawler): string[] => [c.name.toLowerCase(), ...(c.match ?? [])];

// Token -> crawler, for crawlers that send a User-Agent.
const BY_TOKEN = new Map<string, Readonly<AiCrawler>>();
for (const c of aiCrawlers) if (!c.robotsOnly) for (const t of tokensOf(c)) BY_TOKEN.set(t, c);

// Longest first, so "Ai2Bot-Dolma" wins over "AI2Bot" at the same position.
const ALTERNATION = [...BY_TOKEN.keys()]
  .sort((a, b) => b.length - a.length)
  .map(escapeRegex)
  .join("|");

/**
 * Matches the User-Agent of any known AI crawler, case-insensitively, as a whole token:
 * "GPTBot/1.2" matches, "NotGPTBotX" does not. Use it where a regular expression is all you can
 * pass, such as a web server or CDN rule.
 */
export const aiCrawlerPattern: RegExp = new RegExp(`(?<![a-z0-9])(?:${ALTERNATION})(?![a-z0-9])`, "i");

export interface MatchOptions {
  /** Only count crawlers with these purposes, e.g. `["training"]`. */
  purpose?: Purpose | readonly Purpose[];
  /** Crawler names never to count, e.g. `["OAI-SearchBot"]`. Case-insensitive. */
  allow?: readonly string[];
}

export function purposeFilter(purpose: MatchOptions["purpose"]): (c: AiCrawler) => boolean {
  if (purpose === undefined) return () => true;
  const list: readonly string[] = typeof purpose === "string" ? [purpose] : purpose;
  for (const p of list) if (!isPurpose(p)) throw new TypeError(`Unknown purpose "${p}". Use: ${purposes.join(", ")}.`);
  return (c) => list.includes(c.purpose);
}

/**
 * The AI crawler a User-Agent belongs to, or `undefined` when it isn't one.
 *
 * This reads the User-Agent only, which anyone can fake. To be sure a request really comes from
 * the crawler, use `verifyAiCrawler` from "aicrawlers/verify".
 */
export function getAiCrawler(userAgent: string | null | undefined, options: MatchOptions = {}): Readonly<AiCrawler> | undefined {
  if (!userAgent) return undefined;
  const found = aiCrawlerPattern.exec(userAgent);
  const crawler = found ? BY_TOKEN.get(found[0].toLowerCase()) : undefined;
  if (!crawler || !purposeFilter(options.purpose)(crawler)) return undefined;
  if (options.allow?.some((n) => n.toLowerCase() === crawler.name.toLowerCase())) return undefined;
  return crawler;
}

/** Whether a User-Agent belongs to a known AI crawler. */
export function isAiCrawler(userAgent: string | null | undefined, options: MatchOptions = {}): boolean {
  return getAiCrawler(userAgent, options) !== undefined;
}

/** Same as `isAiCrawler`. */
export const isAiBot = isAiCrawler;
