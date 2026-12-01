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
}

const GOOGLE_RDNS = ["googlebot.com", "google.com", "googleusercontent.com"];

const LIST: AiCrawler[] = [
  // OpenAI
  { name: "GPTBot", operator: "OpenAI", purpose: "training", ipRanges: "https://openai.com/gptbot.json" },
  { name: "OAI-SearchBot", operator: "OpenAI", purpose: "search", ipRanges: "https://openai.com/searchbot.json" },
  { name: "ChatGPT-User", operator: "OpenAI", purpose: "user", ipRanges: "https://openai.com/chatgpt-user.json" },
  // Anthropic
  { name: "ClaudeBot", operator: "Anthropic", purpose: "training" },
  { name: "Claude-SearchBot", operator: "Anthropic", purpose: "search" },
  { name: "Claude-User", operator: "Anthropic", purpose: "user" },
  { name: "Claude-Web", operator: "Anthropic", purpose: "other" },
  { name: "anthropic-ai", operator: "Anthropic", purpose: "training" },
  // Perplexity
  { name: "PerplexityBot", operator: "Perplexity", purpose: "search", ipRanges: "https://www.perplexity.com/perplexitybot.json" },
  { name: "Perplexity-User", operator: "Perplexity", purpose: "user", ipRanges: "https://www.perplexity.com/perplexity-user.json" },
  // Google
  { name: "Google-Extended", operator: "Google", purpose: "training", robotsOnly: true },
  { name: "Google-CloudVertexBot", operator: "Google", purpose: "other", rdns: GOOGLE_RDNS },
  { name: "GoogleOther", operator: "Google", purpose: "other", rdns: GOOGLE_RDNS },
  // Apple
  { name: "Applebot", operator: "Apple", purpose: "search", rdns: ["applebot.apple.com"] },
  { name: "Applebot-Extended", operator: "Apple", purpose: "training", robotsOnly: true },
  // Meta
  { name: "Meta-ExternalAgent", operator: "Meta", purpose: "training" },
  { name: "Meta-ExternalFetcher", operator: "Meta", purpose: "user" },
  { name: "FacebookBot", operator: "Meta", purpose: "training" },
  // Others
  { name: "Amazonbot", operator: "Amazon", purpose: "search" },
  { name: "Bytespider", operator: "ByteDance", purpose: "training" },
  { name: "CCBot", operator: "Common Crawl", purpose: "training" },
  { name: "DuckAssistBot", operator: "DuckDuckGo", purpose: "search" },
  { name: "MistralAI-User", operator: "Mistral", purpose: "user" },
  { name: "cohere-training-data-crawler", operator: "Cohere", purpose: "training" },
  { name: "cohere-ai", operator: "Cohere", purpose: "other" },
  { name: "AI2Bot", operator: "Allen Institute for AI", purpose: "training" },
  { name: "Ai2Bot-Dolma", operator: "Allen Institute for AI", purpose: "training" },
  { name: "PanguBot", operator: "Huawei", purpose: "training" },
  { name: "Diffbot", operator: "Diffbot", purpose: "training" },
  { name: "YouBot", operator: "You.com", purpose: "search" },
  { name: "PhindBot", operator: "Phind", purpose: "search" },
  { name: "iaskspider", operator: "iAsk.ai", purpose: "search" },
  { name: "Timpibot", operator: "Timpi", purpose: "training" },
  { name: "ImagesiftBot", operator: "Hive", purpose: "training" },
  { name: "Kangaroo Bot", operator: "Kangaroo LLM", purpose: "training" },
  { name: "img2dataset", operator: "img2dataset", purpose: "training" },
  { name: "FirecrawlAgent", operator: "Firecrawl", purpose: "other" },
  { name: "omgili", operator: "Webz.io", purpose: "training", match: ["omgilibot"] },
  { name: "Webzio-Extended", operator: "Webz.io", purpose: "training", robotsOnly: true },
];

/** Known AI crawlers and fetchers. Frozen: copy it before changing anything. */
export const aiCrawlers: readonly Readonly<AiCrawler>[] = Object.freeze(LIST.map((c) => Object.freeze(c)));

const PURPOSES: readonly Purpose[] = ["training", "search", "user", "other"];

export function isPurpose(value: string): value is Purpose {
  return (PURPOSES as readonly string[]).includes(value);
}

export { PURPOSES as purposes };
