// Bundles the server and all its dependencies into a single file, so plugin stores,
// MCPB packages and `node bundle/discord-mcp.mjs` work without running `npm install`.
import { build } from "esbuild";

await build({
  entryPoints: ["src/index.ts"],
  outfile: "bundle/discord-mcp.mjs",
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node20",
  // Optional native accelerators of ws/discord.js: used when installed, skipped otherwise.
  external: ["zlib-sync", "bufferutil", "utf-8-validate", "erlpack"],
  // Some bundled CommonJS dependencies call require() at runtime.
  banner: {
    js: 'import { createRequire as __createRequire } from "node:module"; const require = __createRequire(import.meta.url);',
  },
  legalComments: "none",
  logLevel: "info",
});
