import assert from "node:assert/strict";
import { test } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { ResultCache, stableStringify } from "../dist/cache.js";
import { CACHE_POLICY, cacheTtlSeconds, invalidatesCache, policyToolNames } from "../dist/cache-policy.js";
import { loadConfig } from "../dist/config.js";
import { createLogger } from "../dist/logger.js";
import { Metrics } from "../dist/metrics.js";
import { formatResult } from "../dist/output.js";
import { createServer, TOOLSET_NAMES } from "../dist/server.js";
import { defineTool, ToolError } from "../dist/tooling.js";

async function connect(tools, { ttlSeconds = 30, maxOutputChars = 50_000 } = {}) {
  const cache = new ResultCache(ttlSeconds * 1000);
  const server = new McpServer({ name: "test", version: "0" });
  for (const tool of tools)
    tool.register(server, {
      cache,
      maxOutputChars,
      requireConfirm: false,
      logger: createLogger("silent"),
      metrics: new Metrics(),
    });
  const [serverSide, clientSide] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "test", version: "0" });
  await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
  const call = async (name, args = {}) => (await client.callTool({ name, arguments: args })).content[0].text;
  return { cache, call };
}

function counter() {
  return { reads: 0, writes: 0 };
}

function fixtureTools(state) {
  return [
    defineTool({
      name: "list_things",
      title: "t",
      description: "d",
      access: "read",
      input: { q: z.string().optional() },
      handler: async ({ q }) => {
        state.reads++;
        return { q, n: state.reads, empty: null };
      },
    }),
    defineTool({
      name: "read_messages",
      title: "t",
      description: "d",
      access: "read",
      input: {},
      handler: async () => {
        state.reads++;
        return state.reads;
      },
    }),
    defineTool({
      name: "rename_thing",
      title: "t",
      description: "d",
      access: "write",
      input: {},
      handler: async () => {
        state.writes++;
        return "ok";
      },
    }),
    defineTool({
      name: "send_message",
      title: "t",
      description: "d",
      access: "write",
      input: {},
      handler: async () => "sent",
    }),
    defineTool({
      name: "fails",
      title: "t",
      description: "d",
      access: "read",
      input: {},
      handler: async () => {
        state.reads++;
        throw new ToolError("nope");
      },
    }),
  ];
}

test("identical reads are served from the cache", async () => {
  const state = counter();
  const { call, cache } = await connect(fixtureTools(state));
  const first = await call("list_things", { q: "a" });
  const second = await call("list_things", { q: "a" });
  assert.equal(first, second);
  assert.equal(state.reads, 1);
  await call("list_things", { q: "b" });
  assert.equal(state.reads, 2);
  assert.deepEqual([cache.stats().hits, cache.stats().misses], [1, 2]);
});

test("concurrent identical reads share one call", async () => {
  const state = counter();
  const { call } = await connect(fixtureTools(state));
  await Promise.all([call("list_things"), call("list_things"), call("list_things")]);
  assert.equal(state.reads, 1);
});

test("a write clears the cache, except writes that cannot change cached reads", async () => {
  const state = counter();
  const { call } = await connect(fixtureTools(state));
  await call("list_things");
  await call("send_message");
  await call("list_things");
  assert.equal(state.reads, 1, "send_message keeps the cache");
  await call("rename_thing");
  await call("list_things");
  assert.equal(state.reads, 2, "rename_thing clears the cache");
});

test("tools marked none are never cached, and errors are not cached", async () => {
  const state = counter();
  const { call } = await connect(fixtureTools(state));
  await call("read_messages");
  await call("read_messages");
  assert.equal(state.reads, 2);
  await call("fails");
  await call("fails");
  assert.equal(state.reads, 4);
});

test("a TTL of 0 disables caching", async () => {
  const state = counter();
  const { call } = await connect(fixtureTools(state), { ttlSeconds: 0 });
  await call("list_things");
  await call("list_things");
  assert.equal(state.reads, 2);
});

test("entries expire and the cache is bounded", async () => {
  let now = 0;
  const cache = new ResultCache(1000, 2, () => now);
  let calls = 0;
  const compute = async () => ++calls;
  await cache.getOrCompute("a", 1000, compute);
  now = 1500;
  await cache.getOrCompute("a", 1000, compute);
  assert.equal(calls, 2, "expired entry is recomputed");
  await cache.getOrCompute("b", 1000, compute);
  await cache.getOrCompute("c", 1000, compute);
  assert.equal(cache.stats().entries, 2);
});

test("cache keys ignore property order", () => {
  assert.equal(stableStringify({ a: 1, b: { d: 1, c: 2 } }), stableStringify({ b: { c: 2, d: 1 }, a: 1 }));
});

test("output drops nulls, is compact and truncates lists on item boundaries", () => {
  assert.equal(formatResult({ a: 1, b: null, c: [] }, 1000), '{"a":1,"c":[]}');
  assert.equal(formatResult(undefined, 1000), "OK");
  const items = Array.from({ length: 200 }, (_, i) => ({ id: i, name: `item-${i}` }));
  const text = formatResult(items, 2000);
  assert.ok(text.length <= 2000);
  const [json, note] = text.split("\n[truncated");
  assert.ok(Array.isArray(JSON.parse(json)));
  assert.match(note, /of 200 items/);
});

test("cache policy tables only mention real tools", async () => {
  const fake = { application: { id: "0" }, user: { id: "0" }, guilds: { cache: new Map() }, rest: {} };
  const { toolNames } = createServer(
    {
      client: fake,
      config: { readOnly: false, toolsets: undefined, maxOutputChars: 1000 },
      resolve: {},
      cache: new ResultCache(0),
    },
    { lazy: true },
  );
  const everything = createServer({
    client: fake,
    config: { readOnly: false, toolsets: undefined, maxOutputChars: 1000 },
    resolve: {},
    cache: new ResultCache(0),
  }).toolNames;
  const known = new Set([...toolNames, ...everything]);
  for (const name of policyToolNames()) assert.ok(known.has(name), `unknown tool in cache policy: ${name}`);
  assert.equal(cacheTtlSeconds("read_messages", 30), 0);
  assert.equal(cacheTtlSeconds("list_roles", 30), 30);
  assert.equal(cacheTtlSeconds("list_voice_regions", 30), 3600);
  assert.equal(cacheTtlSeconds("list_voice_regions", 0), 0);
  assert.equal(invalidatesCache("send_message"), false);
  assert.equal(invalidatesCache("delete_channel"), true);
  assert.ok(Object.keys(CACHE_POLICY).length > 0);
});

test("every toolset can be selected on its own and presets expand", async () => {
  const fake = { application: { id: "0" }, user: { id: "0" }, guilds: { cache: new Map() }, rest: {} };
  const make = (toolsets, readOnly = false) =>
    createServer({
      client: fake,
      config: { readOnly, toolsets, maxOutputChars: 1000 },
      resolve: {},
      cache: new ResultCache(0),
    }).toolNames;
  for (const name of TOOLSET_NAMES) assert.ok(make([name]).length > 0, `${name} is empty`);
  assert.ok(make(["core"]).includes("send_message"));
  assert.ok(!make(["core"]).includes("create_lobby"));
  assert.ok(make(undefined, true).every((name) => !name.startsWith("delete_") && name !== "discord_api_request"));
  assert.throws(() => make(["nope"]), /Unknown toolset/);
});

test("config treats empty variables as unset", () => {
  const config = loadConfig({
    DISCORD_TOKEN: "abc",
    DISCORD_GUILD_ID: "",
    DISCORD_READ_ONLY: "  ",
    DISCORD_TOOLSETS: "",
  });
  assert.equal(config.defaultGuildId, undefined);
  assert.equal(config.readOnly, false);
  assert.equal(config.toolsets, undefined);
  assert.equal(config.cacheTtlSeconds, 30);
  const unresolved = loadConfig({ DISCORD_TOKEN: "abc", DISCORD_GUILD_ID: "\u0024{user_config.guild_id}" });
  assert.equal(unresolved.defaultGuildId, undefined);
  assert.equal(loadConfig({ DISCORD_TOKEN: "abc", DISCORD_CACHE_TTL_SECONDS: "0" }).cacheTtlSeconds, 0);
  assert.throws(() => loadConfig({}), /DISCORD_TOKEN is required/);
  assert.throws(() => loadConfig({ DISCORD_TOKEN: "abc", DISCORD_GUILD_ID: "12" }), /snowflake/);
});
