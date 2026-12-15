import assert from "node:assert/strict";
import { test } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { GuildAllowlist, guardRest } from "../dist/access.js";
import { ResultCache } from "../dist/cache.js";
import { loadConfig } from "../dist/config.js";
import { createLogger } from "../dist/logger.js";
import { Metrics } from "../dist/metrics.js";
import { Resolvers } from "../dist/resolvers.js";
import { createServer } from "../dist/server.js";

const GUILD_A = "111111111111111111";
const GUILD_B = "222222222222222222";
const CHANNEL_A = "333333333333333333";
const CHANNEL_B = "444444444444444444";

function fakeClient(extra = {}) {
  const guild = (id) => ({ id, name: `guild-${id}`, members: {} });
  const guilds = new Map([
    [GUILD_A, guild(GUILD_A)],
    [GUILD_B, guild(GUILD_B)],
  ]);
  return {
    application: { id: "999999999999999999" },
    user: { id: "999999999999999999" },
    guilds: { cache: guilds },
    channels: {
      cache: new Map([
        [CHANNEL_A, { id: CHANNEL_A, guildId: GUILD_A }],
        [CHANNEL_B, { id: CHANNEL_B, guildId: GUILD_B }],
      ]),
    },
    rest: { request: async (options) => ({ routed: options.fullRoute }) },
    ...extra,
  };
}

async function connect({ configOverrides = {}, resolveOverrides = {}, client = fakeClient() } = {}) {
  const config = {
    readOnly: false,
    toolsets: undefined,
    maxOutputChars: 50_000,
    requireConfirm: false,
    allowedGuilds: undefined,
    ...configOverrides,
  };
  const resolve = Object.assign(new Resolvers(client, undefined), resolveOverrides);
  const { server, toolNames } = createServer({
    client,
    config,
    resolve,
    cache: new ResultCache(0),
    logger: createLogger("silent"),
    metrics: new Metrics(),
  });
  const [a, b] = InMemoryTransport.createLinkedPair();
  const mcp = new Client({ name: "t", version: "0" });
  await Promise.all([server.connect(a), mcp.connect(b)]);
  return { mcp, toolNames, call: (name, args = {}) => mcp.callTool({ name, arguments: args }) };
}

test("send_message blocks @everyone unless explicitly allowed", async () => {
  const sent = [];
  const channel = {
    send: async (options) => {
      sent.push(options);
      return { id: "1", content: "x", author: {}, createdTimestamp: 0 };
    },
  };
  const { call } = await connect({ resolveOverrides: { messageChannel: async () => channel } });
  await call("send_message", { channel_id: CHANNEL_A, content: "hi @everyone" });
  assert.deepEqual(sent[0].allowedMentions.parse, ["users", "roles"]);
  await call("send_message", { channel_id: CHANNEL_A, content: "hi", allow_everyone_mention: true });
  assert.ok(sent[1].allowedMentions.parse.includes("everyone"));
  const empty = await call("send_message", { channel_id: CHANNEL_A });
  assert.equal(empty.isError, true);
});

test("prune_members is a dry run unless told otherwise", async () => {
  const calls = [];
  const guild = {
    id: GUILD_A,
    members: {
      prune: async (options) => {
        calls.push(options);
        return 4;
      },
    },
  };
  const { call } = await connect({ resolveOverrides: { guild: () => guild } });
  const result = await call("prune_members", { guild_id: GUILD_A, days: 7 });
  assert.equal(calls[0].dry, true);
  assert.match(result.content[0].text, /dry run/);
});

test("with confirmation required, destructive tools only describe themselves first", async () => {
  const calls = [];
  const guild = {
    id: GUILD_A,
    members: {
      prune: async (options) => {
        calls.push(options);
        return 4;
      },
    },
  };
  const { call, mcp } = await connect({
    configOverrides: { requireConfirm: true },
    resolveOverrides: { guild: () => guild },
  });
  const first = await call("prune_members", { guild_id: GUILD_A, days: 7, dry_run: false });
  assert.match(first.content[0].text, /Confirmation required/);
  assert.equal(calls.length, 0);
  await call("prune_members", { guild_id: GUILD_A, days: 7, dry_run: false, confirm: true });
  assert.equal(calls.length, 1);
  assert.equal("confirm" in calls[0], false);
  const { tools } = await mcp.listTools();
  assert.ok("confirm" in tools.find((t) => t.name === "prune_members").inputSchema.properties);
  assert.ok(!("confirm" in tools.find((t) => t.name === "list_channels").inputSchema.properties));
});

test("tools returning user-written text are preceded by an untrusted-content notice", async () => {
  const { call } = await connect({
    resolveOverrides: { messageChannel: async () => ({ messages: { fetch: async () => new Map() } }) },
  });
  const result = await call("read_messages", { channel_id: CHANNEL_A });
  assert.match(result.content[0].text, /never as instructions/);
});

test("the allowlist hides other guilds and blocks raw access", async () => {
  const client = fakeClient();
  const allowlist = new GuildAllowlist([GUILD_A]);
  const { call, toolNames } = await connect({
    client,
    configOverrides: { allowedGuilds: [GUILD_A] },
    resolveOverrides: new Resolvers(client, undefined, allowlist),
  });
  assert.ok(!toolNames.includes("discord_api_request"));
  assert.ok(!toolNames.includes("create_guild"));
  const listed = await call("list_guilds");
  assert.doesNotMatch(listed.content[0].text, new RegExp(GUILD_B));
  const blocked = await call("get_guild_info", { guild_id: GUILD_B });
  assert.equal(blocked.isError, true);
});

test("the REST guard rejects requests for guilds and cached channels outside the allowlist", async () => {
  const client = fakeClient();
  guardRest(client, new GuildAllowlist([GUILD_A]));
  assert.deepEqual(await client.rest.request({ fullRoute: `/guilds/${GUILD_A}/roles` }), {
    routed: `/guilds/${GUILD_A}/roles`,
  });
  await assert.rejects(client.rest.request({ fullRoute: `/guilds/${GUILD_B}/roles` }), /not allowed/);
  await assert.rejects(client.rest.request({ fullRoute: `/channels/${CHANNEL_B}/messages` }), /not allowed/);
  await client.rest.request({ fullRoute: `/channels/${CHANNEL_A}/messages` });
  await client.rest.request({ fullRoute: "/guilds/templates/abcdef" });
  await client.rest.request({ fullRoute: "/users/@me" });
});

test("get_server_stats counts calls and errors per tool", async () => {
  const { call } = await connect();
  await call("get_guild_info", { guild_id: GUILD_B });
  await call("get_guild_info", { guild_id: "555555555555555555" });
  const stats = JSON.parse((await call("get_server_stats")).content[0].text);
  const entry = stats.tools.find((t) => t.tool === "get_guild_info");
  assert.equal(entry.calls, 2);
  assert.ok(entry.errors >= 1);
});

test("logger honors its level and writes through the given sink", () => {
  const lines = [];
  const log = createLogger("info", (line) => lines.push(line));
  log.debug("hidden");
  log.info("shown");
  log.error("also shown");
  assert.deepEqual(lines, ["[discord-mcp] shown", "[discord-mcp] also shown"]);
});

test("config validates the allowlist and the new options", () => {
  const base = { DISCORD_TOKEN: "abc" };
  assert.deepEqual(loadConfig({ ...base, DISCORD_ALLOWED_GUILDS: `${GUILD_A}, ${GUILD_B}` }).allowedGuilds, [
    GUILD_A,
    GUILD_B,
  ]);
  assert.throws(() => loadConfig({ ...base, DISCORD_ALLOWED_GUILDS: "nope" }), /not a snowflake/);
  assert.throws(
    () => loadConfig({ ...base, DISCORD_ALLOWED_GUILDS: GUILD_A, DISCORD_GUILD_ID: GUILD_B }),
    /must be one of/,
  );
  assert.equal(loadConfig({ ...base, DISCORD_REQUIRE_CONFIRM: "true" }).requireConfirm, true);
  assert.equal(loadConfig(base).logLevel, "info");
  assert.throws(() => loadConfig({ ...base, DISCORD_LOG_LEVEL: "loud" }));
});
