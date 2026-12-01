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
  { name: "ChatGPT Agent", operator: "OpenAI", purpose: "user" },
  { name: "OAI-AdsBot", operator: "OpenAI", purpose: "other" },
  // Anthropic
  { name: "ClaudeBot", operator: "Anthropic", purpose: "training" },
  { name: "Claude-SearchBot", operator: "Anthropic", purpose: "search" },
  { name: "Claude-User", operator: "Anthropic", purpose: "user" },
  { name: "Claude-Web", operator: "Anthropic", purpose: "other" },
  { name: "anthropic-ai", operator: "Anthropic", purpose: "training" },
  { name: "Claude-Code", operator: "Anthropic", purpose: "user" },
  { name: "Claude-Agent", operator: "Anthropic", purpose: "user" },
  // Perplexity
  { name: "PerplexityBot", operator: "Perplexity", purpose: "search", ipRanges: "https://www.perplexity.com/perplexitybot.json" },
  { name: "Perplexity-User", operator: "Perplexity", purpose: "user", ipRanges: "https://www.perplexity.com/perplexity-user.json" },
  // Google
  { name: "Google-Extended", operator: "Google", purpose: "training", robotsOnly: true },
  { name: "Google-CloudVertexBot", operator: "Google", purpose: "other", rdns: GOOGLE_RDNS },
  { name: "GoogleOther", operator: "Google", purpose: "other", rdns: GOOGLE_RDNS },
  { name: "GoogleOther-Image", operator: "Google", purpose: "other", rdns: GOOGLE_RDNS },
  { name: "GoogleOther-Video", operator: "Google", purpose: "other", rdns: GOOGLE_RDNS },
  { name: "Gemini-Deep-Research", operator: "Google", purpose: "user" },
  { name: "Google-NotebookLM", operator: "Google", purpose: "user" },
  { name: "GoogleAgent-Mariner", operator: "Google", purpose: "user" },
  { name: "Google-Agent", operator: "Google", purpose: "user" },
  // Apple
  { name: "Applebot", operator: "Apple", purpose: "search", rdns: ["applebot.apple.com"] },
  { name: "Applebot-Extended", operator: "Apple", purpose: "training", robotsOnly: true },
  // Meta
  { name: "Meta-ExternalAgent", operator: "Meta", purpose: "training" },
  { name: "Meta-ExternalFetcher", operator: "Meta", purpose: "user" },
  { name: "FacebookBot", operator: "Meta", purpose: "training" },
  { name: "meta-webindexer", operator: "Meta", purpose: "search" },
  // Amazon
  { name: "Amazonbot", operator: "Amazon", purpose: "search", rdns: ["crawl.amazonbot.amazon"] },
  { name: "Amzn-SearchBot", operator: "Amazon", purpose: "search" },
  { name: "Amzn-User", operator: "Amazon", purpose: "user" },
  { name: "NovaAct", operator: "Amazon", purpose: "user" },
  { name: "bedrockbot", operator: "Amazon", purpose: "other" },
  // Microsoft
  { name: "AzureAI-SearchBot", operator: "Microsoft", purpose: "search" },
  // Mistral
  { name: "MistralAI-Training", operator: "Mistral", purpose: "training" },
  { name: "MistralAI-Index", operator: "Mistral", purpose: "search" },
  { name: "MistralAI-User", operator: "Mistral", purpose: "user" },
  // xAI
  { name: "xAI-Grok", operator: "xAI", purpose: "training" },
  { name: "GrokBot", operator: "xAI", purpose: "other" },
  // ByteDance
  { name: "Bytespider", operator: "ByteDance", purpose: "training" },
  { name: "TikTokSpider", operator: "ByteDance", purpose: "training" },
  { name: "DoubaoBot", operator: "ByteDance", purpose: "other" },
  // Other AI companies
  { name: "DeepSeekBot", operator: "DeepSeek", purpose: "training" },
  { name: "QwenBot", operator: "Alibaba", purpose: "training" },
  { name: "KimiBot", operator: "Moonshot AI", purpose: "training" },
  { name: "MoonshotBot", operator: "Moonshot AI", purpose: "training" },
  { name: "Kimi-SearchBot", operator: "Moonshot AI", purpose: "search" },
  { name: "Kimi-User", operator: "Moonshot AI", purpose: "user" },
  { name: "TongyiBot", operator: "Alibaba", purpose: "user" },
  { name: "Hunyuan", operator: "Tencent", purpose: "training" },
  { name: "ERNIEBot", operator: "Baidu", purpose: "training" },
  { name: "YiyanBot", operator: "Baidu", purpose: "user" },
  { name: "YiBot", operator: "01.AI", purpose: "training" },
  { name: "CCBot", operator: "Common Crawl", purpose: "training" },
  { name: "DuckAssistBot", operator: "DuckDuckGo", purpose: "search" },
  { name: "cohere-training-data-crawler", operator: "Cohere", purpose: "training" },
  { name: "cohere-ai", operator: "Cohere", purpose: "other" },
  { name: "AI2Bot", operator: "Allen Institute for AI", purpose: "training" },
  { name: "Ai2Bot-Dolma", operator: "Allen Institute for AI", purpose: "training" },
  { name: "PanguBot", operator: "Huawei", purpose: "training" },
  { name: "PetalBot", operator: "Huawei", purpose: "search" },
  { name: "YandexAdditional", operator: "Yandex", purpose: "other", match: ["yandexadditionalbot"] },
  { name: "Bravebot", operator: "Brave", purpose: "search" },
  { name: "kagi-fetcher", operator: "Kagi", purpose: "user" },
  { name: "ExaBot", operator: "Exa", purpose: "search" },
  { name: "TavilyBot", operator: "Tavily", purpose: "search" },
  { name: "LinerBot", operator: "Liner", purpose: "other" },
  { name: "Manus-User", operator: "Manus", purpose: "user" },
  { name: "Diffbot", operator: "Diffbot", purpose: "training" },
  { name: "YouBot", operator: "You.com", purpose: "search" },
  { name: "PhindBot", operator: "Phind", purpose: "search" },
  { name: "iaskspider", operator: "iAsk.ai", purpose: "search" },
  { name: "Timpibot", operator: "Timpi", purpose: "training" },
  { name: "ImagesiftBot", operator: "Hive", purpose: "training" },
  { name: "Kangaroo Bot", operator: "Kangaroo LLM", purpose: "training" },
  { name: "img2dataset", operator: "img2dataset", purpose: "training" },
  { name: "FirecrawlAgent", operator: "Firecrawl", purpose: "other" },
  { name: "Crawl4AI", operator: "Crawl4AI (open source)", purpose: "other" },
  { name: "Brightbot", operator: "Bright Data", purpose: "other" },
  { name: "Cloudflare-AutoRAG", operator: "Cloudflare", purpose: "search" },
  { name: "LAIONDownloader", operator: "LAION", purpose: "training" },
  { name: "SemrushBot-OCOB", operator: "Semrush", purpose: "other" },
  { name: "Cotoyogi", operator: "ROIS (Japan)", purpose: "training" },
  { name: "ICC-Crawler", operator: "NICT (Japan)", purpose: "training" },
  { name: "omgili", operator: "Webz.io", purpose: "training", match: ["omgilibot"] },
  { name: "Webzio-Extended", operator: "Webz.io", purpose: "training", robotsOnly: true },
];

/** The date the list was last reviewed against operators' documentation and the ai.robots.txt list. */
export const listUpdated = "2026-12-01";

/** Known AI crawlers and fetchers. Frozen: copy it before changing anything. */
export const aiCrawlers: readonly Readonly<AiCrawler>[] = Object.freeze(LIST.map((c) => Object.freeze(c)));

const PURPOSES: readonly Purpose[] = ["training", "search", "user", "other"];

export function isPurpose(value: string): value is Purpose {
  return (PURPOSES as readonly string[]).includes(value);
}

export { PURPOSES as purposes };
