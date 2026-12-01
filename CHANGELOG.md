# Changelog

## 1.0.0

- First release.
- 39 AI crawlers with operator and purpose (training, AI search, user fetch, other), plus official IP-range lists or reverse-DNS hostnames where the operator publishes them.
- `isAiCrawler()` (also `isAiBot()`) and `getAiCrawler()`, with a `purpose` filter.
- `aiCrawlerPattern` for web server, CDN and WAF rules.
- `robotsTxt()` and `nginxMap()` rule generators, including robots.txt-only tokens such as Google-Extended and Applebot-Extended.
- CLI: `npx aicrawlers check | list | robots | nginx`.
- Zero dependencies; ESM and CommonJS with types.
