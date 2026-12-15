#!/usr/bin/env node
/**
 * Manual end-to-end check against a real Discord server. Never runs in CI.
 *
 *   DISCORD_TOKEN=... SMOKE_GUILD_ID=... node scripts/smoke.mjs
 *
 * Use a throwaway test server. The script creates a category, a text channel, a role and a message,
 * reads them back, checks the cache, and deletes everything it created (even when a step fails).
 */
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const guildId = process.env.SMOKE_GUILD_ID;
if (!process.env.DISCORD_TOKEN || !guildId) {
  console.error("Set DISCORD_TOKEN and SMOKE_GUILD_ID (a test server the bot is in).");
  process.exit(1);
}

const entry = fileURLToPath(new URL("../dist/index.js", import.meta.url));
const transport = new StdioClientTransport({
  command: process.execPath,
  args: [entry],
  env: { ...process.env, DISCORD_GUILD_ID: guildId, DISCORD_ALLOWED_GUILDS: guildId, DISCORD_LOG_LEVEL: "error" },
  stderr: "inherit",
});
const client = new Client({ name: "discord-mcp-smoke", version: "1.0.0" });

const created = { channels: [], roles: [] };
let failures = 0;

const preloaded = new Set();

async function call(name, args = {}) {
  if (name !== "search_tools" && !preloaded.has(name)) {
    await client.callTool({ name: "search_tools", arguments: { names: [name] } });
    preloaded.add(name);
  }
  const result = await client.callTool({ name, arguments: args });
  const text = result.content.filter((part) => part.type === "text").at(-1)?.text ?? "";
  if (result.isError) throw new Error(`${name}: ${text}`);
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

async function step(label, run) {
  try {
    await run();
    console.log(`ok    ${label}`);
  } catch (error) {
    failures++;
    console.log(`FAIL  ${label}\n      ${error instanceof Error ? error.message : error}`);
  }
}

await client.connect(transport);
const suffix = Date.now().toString(36);
let channelId;
let messageId;

try {
  await step("get_guild_info", async () => {
    const info = await call("get_guild_info");
    if (info.id !== guildId) throw new Error("returned another guild");
  });

  await step("create_channel (category + text channel)", async () => {
    const category = await call("create_channel", { name: `smoke-${suffix}`, kind: "category" });
    created.channels.push(category.id);
    const text = await call("create_channel", { name: `smoke-text-${suffix}`, kind: "text", parent_id: category.id });
    created.channels.push(text.id);
    channelId = text.id;
  });

  await step("list_channels sees the new channel", async () => {
    const { categories, uncategorized } = await call("list_channels");
    const all = [...categories.flatMap((category) => category.channels), ...uncategorized];
    if (!all.some((channel) => channel.id === channelId)) throw new Error("new channel missing (stale cache?)");
  });

  await step("create_role and list_roles", async () => {
    const role = await call("create_role", { name: `smoke-${suffix}`, color: "#5865F2" });
    created.roles.push(role.id);
    const roles = await call("list_roles");
    if (!roles.some((candidate) => candidate.id === role.id)) throw new Error("new role missing");
  });

  await step("send_message, read_messages, add_reaction", async () => {
    const message = await call("send_message", { channel_id: channelId, content: "smoke test @everyone" });
    messageId = message.id;
    const messages = await call("read_messages", { channel_id: channelId, limit: 5 });
    if (!messages.some((candidate) => candidate.id === messageId)) throw new Error("message not read back");
    await call("add_reaction", { channel_id: channelId, message_id: messageId, emoji: "✅" });
  });

  await step("create_thread", async () => {
    await call("create_thread", { channel_id: channelId, name: "smoke thread", message_id: messageId });
  });

  await step("cache serves repeated reads", async () => {
    await call("list_roles");
    await call("list_roles");
    const stats = await call("get_cache_stats");
    if (stats.hits < 1) throw new Error(`no cache hit recorded: ${JSON.stringify(stats)}`);
  });

  await step("the allowlist blocks other guilds", async () => {
    try {
      await call("get_guild_info", { guild_id: "100000000000000000" });
    } catch {
      return;
    }
    throw new Error("a guild outside the allowlist was reachable");
  });
} finally {
  for (const id of created.roles) {
    await call("delete_role", { role_id: id }).catch((error) => console.log(`cleanup: ${error.message}`));
  }
  for (const id of created.channels.reverse()) {
    await call("delete_channel", { channel_id: id }).catch((error) => console.log(`cleanup: ${error.message}`));
  }
  await client.close();
}

console.log(failures === 0 ? "\nAll steps passed." : `\n${failures} step(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
