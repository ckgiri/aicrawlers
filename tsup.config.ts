import { readFileSync } from "node:fs";
import { defineConfig, type Options } from "tsup";

const { version } = JSON.parse(readFileSync("./package.json", "utf8")) as { version: string };
// known-ai-bots (the crawler list) is bundled in, so aicrawlers has no runtime dependencies.
const shared: Options = { target: "node18", removeNodeProtocol: false, noExternal: ["known-ai-bots"], define: { __VERSION__: JSON.stringify(version) } };

// The two builds run in parallel, so neither cleans dist (that could delete the other's output).
// package.json scripts clear dist once before building.
export default defineConfig([
  { ...shared, entry: { index: "src/index.ts", verify: "src/verify.ts" }, format: ["esm", "cjs"], dts: true },
  { ...shared, entry: { cli: "src/cli.ts" }, format: ["esm"] },
]);
