# Changelog

## 1.2.2

- Fix: 1.2.1 was published without the `aicrawlers` command (`npx aicrawlers`). It's back.

## 1.2.1

- README: clearer description of how the list is checked each week. No code changes.

## 1.2.0

- **The list now comes from [Known AI Bots](https://github.com/ckgiri/known-ai-bots)**, the open list behind aicrawlers. It's bundled in, so there are still no dependencies.
- **102 crawlers** (was 87). New: Cloudflare-AI-Search, Google-GeminiNotebook, ExaSearchBot, ExaUser, ElevenlabsBot, ElevenlabsCrawler, Reflectionbot, SBIntuitionsBot, ShapBot, Shap-User, LinkupBot, atlassian-bot, amazon-kendra, amazon-QBusiness, Diffbot-User, Liner-User, KlaviyoAIBot, Mozilla-Tabstack, Haiku-SearchBot, TerraCotta and Channel3Bot.
- **Removed** tokens that no operator documents or that caused false matches: ExaBot (it also matched Exalead's unrelated Exabot), Claude-Code (Claude Code fetches as Claude-User), Crawl4AI, LAIONDownloader, MoonshotBot and YiBot.
- **Corrected purposes** from the operators' own documentation: Amazonbot is `training` (Amazon says it may train Amazon AI models); Diffbot, ImagesiftBot, omgili, Cotoyogi and ICC-Crawler are `other` (not documented as training).
- **New fields** on each crawler: `docs` (the operator's documentation, for 71 of them), `respectsRobotsTxt` (what the operator says), `signatureAgent` (for bots that sign their requests) and `notes`.
- **More bots can be verified:** official IP lists for OAI-AdsBot, CCBot, DuckAssistBot, Applebot, Google's crawlers and agents, Mistral and Kimi, and reverse DNS for PetalBot, YouBot and Yandex.
- Cloudflare-AutoRAG is now a robots.txt-only token (Cloudflare renamed the crawler to Cloudflare-AI-Search).

## 1.1.0

- **87 AI crawlers** (was 39), including ChatGPT Agent, OAI-AdsBot, Claude-Code, Claude-Agent, Gemini-Deep-Research, Google-NotebookLM, GoogleAgent-Mariner, meta-webindexer, Amzn-SearchBot, Amzn-User, NovaAct, AzureAI-SearchBot, MistralAI-Training, MistralAI-Index, xAI-Grok, GrokBot, TikTokSpider, DoubaoBot, DeepSeekBot, QwenBot, KimiBot, Hunyuan, ERNIEBot, PetalBot, YandexAdditional, Bravebot, ExaBot, TavilyBot and Cloudflare-AutoRAG.
- **Catch fake bots:** `verifyAiCrawler({ userAgent, ip })` from `aicrawlers/verify` checks the operator's official IP ranges or reverse DNS, and says `verified: true`, `false` or `null` (can't tell), with a reason. CLI: `npx aicrawlers verify <ip> "<user agent>"`.
- **Blocking rules for more servers:** `apacheRules()` (.htaccess), `caddyRules()`, `cloudflareExpression()` and `cloudflareExpressions()` (split to fit Cloudflare's 4096-character limit), and `nextProxy()` (Next.js `proxy.ts`). CLI: `npx aicrawlers apache | caddy | cloudflare | next`.
- `allow` option for `isAiCrawler()` and `getAiCrawler()`.
- `listUpdated`: the date the list was last reviewed.
- The list is checked every week against the ai.robots.txt list and the operators' IP-range files; changes open an issue for review.
- README: the full table of supported crawlers, and how to block AI crawlers on each platform.

## 1.0.0

- First release.
- 39 AI crawlers with operator and purpose (training, AI search, user fetch, other), plus official IP-range lists or reverse-DNS hostnames where the operator publishes them.
- `isAiCrawler()` (also `isAiBot()`) and `getAiCrawler()`, with a `purpose` filter.
- `aiCrawlerPattern` for web server, CDN and WAF rules.
- `robotsTxt()` and `nginxMap()` rule generators, including robots.txt-only tokens such as Google-Extended and Applebot-Extended.
- CLI: `npx aicrawlers check | list | robots | nginx`.
- Zero dependencies; ESM and CommonJS with types.
