import { readFileSync } from "node:fs";
import { defineConfig } from "tsup";

const { version } = JSON.parse(readFileSync("./package.json", "utf8")) as { version: string };
const shared = { target: "node18", define: { __VERSION__: JSON.stringify(version) } } as const;

export default defineConfig([
  { ...shared, entry: { index: "src/index.ts" }, format: ["esm", "cjs"], dts: true, clean: true },
  { ...shared, entry: { cli: "src/cli.ts" }, format: ["esm"] },
]);
