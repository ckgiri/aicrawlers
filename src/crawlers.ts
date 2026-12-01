// The list comes from Known AI Bots (https://github.com/known-ai-bots/known-ai-bots), the open,
// sourced list of AI bots. It is bundled in at build time, so aicrawlers has no dependencies.
import data from "known-ai-bots/bots.json";

export type Purpose = "training" | "search" | "user" | "other";

export interface AiCrawler {
  /** Product token: what the crawler sends in its User-Agent and obeys in robots.txt. */
  name: string;
  /** Company or project that runs it. */
  operator: string;
  /**
   * What it collects pages for, from the operator's documentation:
   * - "training": data to train AI models
   * - "search": an AI search or answer product
   * - "user": fetches a page because a person asked an assistant about it
   * - "other": anything else, or not documented
   */
  purpose: Purpose;
  /** Extra lowercase strings matched in the User-Agent. The name always matches. */
  match?: string[];
  /** Only used in robots.txt: it never appears in a User-Agent. */
  robotsOnly?: boolean;
  /** URL of the operator's official JSON list of IP ranges, to tell real requests from fakes. */
  ipRanges?: string;
  /** Reverse-DNS hostname suffixes of real requests, confirmed with a forward lookup. */
  rdns?: string[];
  /** The operator's documentation of the crawler. */
  docs?: string;
  /** What the operator says: "yes" (obeys robots.txt), "no" (robots.txt doesn't apply) or "partial". */
  respectsRobotsTxt?: "yes" | "no" | "partial";
  /** For crawlers that sign their requests (Web Bot Auth): the Signature-Agent value. */
  signatureAgent?: string;
  /** Anything a site owner should know, in a sentence or two. */
  notes?: string;
}

interface KnownBot {
  name: string;
  operator: string;
  purpose: string;
  robotsTxtOnly?: boolean;
  userAgentTokens?: string[];
  ipRanges?: string;
  reverseDns?: string[];
  docs?: string;
  respectsRobotsTxt?: string;
  signatureAgent?: string;
  notes?: string;
}

const PURPOSES: readonly Purpose[] = ["training", "search", "user", "other"];

export function isPurpose(value: string): value is Purpose {
  return (PURPOSES as readonly string[]).includes(value);
}

function toCrawler(b: KnownBot): AiCrawler {
  if (!isPurpose(b.purpose)) throw new Error(`known-ai-bots: unknown purpose "${b.purpose}" for ${b.name}`);
  const c: AiCrawler = { name: b.name, operator: b.operator, purpose: b.purpose };
  if (b.userAgentTokens?.length) c.match = [...b.userAgentTokens];
  if (b.robotsTxtOnly) c.robotsOnly = true;
  if (b.ipRanges) c.ipRanges = b.ipRanges;
  if (b.reverseDns?.length) c.rdns = [...b.reverseDns];
  if (b.docs) c.docs = b.docs;
  if (b.respectsRobotsTxt === "yes" || b.respectsRobotsTxt === "no" || b.respectsRobotsTxt === "partial") c.respectsRobotsTxt = b.respectsRobotsTxt;
  if (b.signatureAgent) c.signatureAgent = b.signatureAgent;
  if (b.notes) c.notes = b.notes;
  return c;
}

/** The date the list was last reviewed against operators' documentation. */
export const listUpdated: string = data.updated;

/** Known AI crawlers and fetchers. Frozen: copy it before changing anything. */
export const aiCrawlers: readonly Readonly<AiCrawler>[] = Object.freeze((data.bots as KnownBot[]).map((b) => Object.freeze(toCrawler(b))));

export { PURPOSES as purposes };
