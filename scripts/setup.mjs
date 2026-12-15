#!/usr/bin/env node
// Registers this server in Claude Code or Codex CLI:
//   DISCORD_TOKEN=... node scripts/setup.mjs claude [--scope user|project|local]
//   DISCORD_TOKEN=... node scripts/setup.mjs codex
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const entry = resolve(root, "bundle", "discord-mcp.mjs");
const [client, ...flags] = process.argv.slice(2);
const token = process.env.DISCORD_TOKEN;

function fail(message) {
  console.error(message);
  process.exit(1);
}

if (client !== "claude" && client !== "codex")
  fail("Usage: node scripts/setup.mjs <claude|codex> [--scope user|project|local]");
if (!token) fail("Set DISCORD_TOKEN in the environment first (the bot token from the Discord developer portal).");
if (!/^[\w.-]+$/.test(token)) fail("DISCORD_TOKEN contains unexpected characters.");
if (!existsSync(entry)) fail(`Missing ${entry}. Run "npm install && npm run build" first.`);

const scopeIndex = flags.indexOf("--scope");
const scope = scopeIndex >= 0 ? flags[scopeIndex + 1] : "user";

const args =
  client === "claude"
    ? ["mcp", "add", "--scope", scope, "discord", "-e", `DISCORD_TOKEN=${token}`, "--", "node", entry]
    : ["mcp", "add", "discord", "--env", `DISCORD_TOKEN=${token}`, "--", "node", entry];

// shell: true so that claude.cmd / codex.cmd resolve on Windows; the token was validated above.
const result = spawnSync(client, args, { stdio: "inherit", shell: process.platform === "win32" });
if (result.error) fail(`Could not run "${client}": ${result.error.message}`);
process.exit(result.status ?? 1);
