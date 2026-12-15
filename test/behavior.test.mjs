import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { ChannelType, Collection, DiscordAPIError } from "discord.js";
import { ResultCache } from "../dist/cache.js";
import { createLogger } from "../dist/logger.js";
import { Metrics } from "../dist/metrics.js";
import { Resolvers } from "../dist/resolvers.js";
import { createServer } from "../dist/server.js";
import { describeError } from "../dist/tooling.js";
import { planLayout } from "../dist/tools/builder/layout/plan.js";
import { planStructure } from "../dist/tools/channels/structure.js";
import { childrenOf } from "../dist/tools/channels/sync.js";
import { serializeWebhook } from "../dist/tools/webhooks/shared.js";

const id = (n) => String(n).padStart(18, "0");

function overwrite(target, allow, deny) {
  return { id: target, type: 0, allow: { bitfield: allow }, deny: { bitfield: deny } };
}

function fakeChannel(n, type, parentId, overwrites = []) {
  return {
    id: id(n),
    name: `channel-${n}`,
    type,
    parentId,
    isThread: () => false,
    permissionOverwrites: { cache: new Collection(overwrites.map((o) => [o.id, o])) },
  };
}

function fakeGuild(channels, { features = [], roles = [] } = {}) {
  const guild = {
    id: id(1),
    features,
    members: {},
    channels: { cache: new Collection(channels.map((c) => [c.id, c])) },
    roles: {
      everyone: { id: id(1), name: "@everyone" },
      cache: new Collection(roles.map((r) => [r.id, r])),
    },
  };
  for (const channel of channels) channel.guild = guild;
  return guild;
}

test("channels are looked up by exact name, and ambiguity is explained", async () => {
  const guild = fakeGuild([fakeChannel(10, ChannelType.GuildText), fakeChannel(11, ChannelType.GuildText)]);
  guild.channels.cache.get(id(11)).name = "channel-10";
  const client = { guilds: { cache: new Map([[guild.id, guild]]) }, channels: { fetch: async () => null } };
  const resolve = new Resolvers(client, undefined);
  await assert.rejects(() => resolve.channel("#channel-10"), /Several channels are named/);
  await assert.rejects(() => resolve.channel("missing"), /No channel named/);
});

test("a category reports which of its channels are synced and which have their own overwrites", () => {
  const shared = [overwrite(id(1), 0n, 1024n)];
  const category = fakeChannel(20, ChannelType.GuildCategory, null, shared);
  const synced = fakeChannel(21, ChannelType.GuildText, category.id, shared);
  const custom = fakeChannel(22, ChannelType.GuildText, category.id, [overwrite(id(1), 1024n, 0n)]);
  fakeGuild([category, synced, custom]);
  const { synced: followers, custom: own } = childrenOf(category);
  assert.deepEqual(
    followers.map((c) => c.id),
    [synced.id],
  );
  assert.deepEqual(
    own.map((c) => c.id),
    [custom.id],
  );
});

test("a structure with an unknown role or a Community-only kind is rejected before anything is created", () => {
  const guild = fakeGuild([]);
  const request = (channel) => [{ name: "area", channels: [{ name: "c", kind: "text", ...channel }] }];
  assert.throws(
    () => planStructure(guild, request({ permissions: [{ role: "Ghost", allow: ["ViewChannel"] }] })),
    /Role "Ghost" not found/,
  );
  assert.throws(() => planStructure(guild, request({ kind: "forum" })), /Community/);
  assert.equal(planStructure(guild, request({})).categories.length, 1);
});

test("a layout can downgrade Community-only kinds and refuses unknown roles in overwrites", () => {
  const guild = fakeGuild([]);
  const options = { dryRun: true, downgradeKinds: true, rollback: true, reason: undefined };
  const layout = { categories: [{ name: "x", channels: [{ name: "f", kind: "forum" }] }] };
  assert.deepEqual(planLayout(guild, layout, options).downgraded, ["f: forum -> text"]);
  assert.throws(() => planLayout(guild, layout, { ...options, downgradeKinds: false }), /Community/);
  const bad = { categories: [{ channels: [{ name: "a", kind: "text", permissions: [{ role: "Ghost" }] }] }] };
  assert.throws(() => planLayout(guild, bad, options), /Ghost/);
});

test("webhook URLs are only returned when asked for", () => {
  const webhook = { id: id(5), name: "w", channelId: id(6), owner: null, url: "https://example.invalid/secret" };
  assert.equal("url" in serializeWebhook(webhook), false);
  assert.equal(serializeWebhook(webhook, true).url, webhook.url);
});

test("errors always say what happened and whether anything changed", () => {
  assert.match(describeError(new Error(""), "write"), /no message[\s\S]*may or may not have been applied/);
  assert.equal(describeError(new Error("boom"), "read"), "boom");
  const rejected = new DiscordAPIError(
    {
      code: 50035,
      message: "Invalid Form Body",
      errors: { type: { _errors: [{ message: "Value must be one of (0, 2, 4)." }] } },
    },
    50035,
    400,
    "PATCH",
    "https://discord.com/api/v10/channels/1",
    {},
  );
  const text = describeError(rejected, "write");
  assert.match(text, /type: Value must be one of/);
  assert.match(text, /enable_community_mode/);
  assert.match(text, /nothing was changed/);
});

function sourceFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? sourceFiles(path) : path.endsWith(".ts") ? [path] : [];
  });
}

test("the server keeps no state on disk, so updating it cannot lose anything", () => {
  const writers = /\b(writeFile|appendFile|createWriteStream|mkdir|rename|unlink|rmSync)(Sync)?\(/;
  for (const file of sourceFiles("src")) {
    assert.doesNotMatch(readFileSync(file, "utf8"), writers, `${file} writes to disk`);
  }
});

test("updating the plugin never asks for new mandatory settings", () => {
  const { userConfig } = JSON.parse(readFileSync(".claude-plugin/plugin.json", "utf8"));
  const required = Object.entries(userConfig).filter(([, option]) => option.required);
  assert.deepEqual(
    required.map(([key]) => key),
    ["discord_token"],
  );
});

function lazyServer(configOverrides = {}) {
  const fake = { application: { id: "0" }, user: { id: "0" }, guilds: { cache: new Map() }, rest: {} };
  const context = {
    client: fake,
    config: { readOnly: false, toolsets: undefined, maxOutputChars: 50_000, ...configOverrides },
    resolve: {},
    cache: new ResultCache(0),
    logger: createLogger("silent"),
    metrics: new Metrics(),
  };
  return createServer(context, { lazy: true });
}

async function connectTo(server) {
  const [a, b] = InMemoryTransport.createLinkedPair();
  const mcp = new Client({ name: "t", version: "0" });
  await Promise.all([server.connect(a), mcp.connect(b)]);
  return mcp;
}

const search = async (mcp, args) =>
  JSON.parse((await mcp.callTool({ name: "search_tools", arguments: args })).content[0].text);

test("the real server lists only search_tools and loads what a keyword search finds", async () => {
  const { server, toolNames } = lazyServer();
  assert.deepEqual(toolNames, ["search_tools"]);
  const mcp = await connectTo(server);
  assert.deepEqual(
    (await mcp.listTools()).tools.map((tool) => tool.name),
    ["search_tools"],
  );

  const found = await search(mcp, { query: "ban members" });
  const names = found.matches.map((match) => match.name);
  assert.ok(names.includes("ban_member") && names.includes("ban_members_bulk"));
  assert.ok(found.matches.every((match) => match.newly_loaded && match.arguments.length > 0));
  const listed = (await mcp.listTools()).tools.map((tool) => tool.name);
  assert.ok(listed.includes("ban_member"));
  assert.ok(!listed.includes("create_scheduled_events_bulk"));

  const again = await search(mcp, { query: "ban members" });
  assert.ok(again.matches.every((match) => !match.newly_loaded));
});

test("search finds tools by exact name, by toolset and by singular or plural words", async () => {
  const mcp = await connectTo(lazyServer().server);
  assert.equal(
    (await search(mcp, { query: "create_channel_structure", load: false })).matches[0].name,
    "create_channel_structure",
  );
  assert.ok(
    (await search(mcp, { query: "forum", load: false })).matches.some((match) => match.name === "set_forum_tags"),
  );
  assert.ok(
    (await search(mcp, { query: "schedule events", load: false })).matches.some(
      (match) => match.name === "create_scheduled_events_bulk",
    ),
  );
  const exact = await search(mcp, { names: ["get_role"], load: true });
  assert.equal(exact.matches[0].name, "get_role");
  const none = await search(mcp, { query: "zzzz" });
  assert.deepEqual(none.matches, []);
  assert.ok(none.groups.length > 0);
});

test("browsing does not load, and read-only mode and the allowlist limit what can be found", async () => {
  const { server } = lazyServer({ readOnly: true, allowedGuilds: ["111111111111111111"] });
  const mcp = await connectTo(server);
  const browse = await search(mcp, { query: "channel", load: false });
  assert.ok(browse.matches.length > 0 && browse.matches.every((match) => !match.newly_loaded));
  assert.deepEqual(
    (await mcp.listTools()).tools.map((tool) => tool.name),
    ["search_tools"],
  );
  assert.ok((await search(mcp, { query: "delete channel" })).matches.every((match) => match.access === "read"));
  assert.deepEqual(
    (await search(mcp, { query: "raw api request", load: false })).matches.filter((m) => m.toolset === "raw"),
    [],
  );
});

test("the toolsets setting still limits what can be found", async () => {
  const mcp = await connectTo(lazyServer({ toolsets: ["roles"] }).server);
  const found = await search(mcp, { query: "channel message ban role", limit: 20, load: false });
  assert.ok(found.matches.length > 0 && found.matches.every((match) => match.toolset === "roles"));
});

test("a channel id outside the allowlist is not readable, even from the cache", async () => {
  const guild = fakeGuild([fakeChannel(30, ChannelType.GuildText)]);
  const channel = guild.channels.cache.get(id(30));
  channel.guildId = guild.id;
  channel.isDMBased = () => false;
  const client = { guilds: { cache: new Map([[guild.id, guild]]) }, channels: { fetch: async () => channel } };
  const allowed = { has: (value) => value === id(99) };
  await assert.rejects(() => new Resolvers(client, undefined, allowed).channel(channel.id), /not found/);
  assert.equal((await new Resolvers(client, undefined).channel(channel.id)).id, channel.id);
  await assert.rejects(() => new Resolvers(client, undefined).channel(channel.id, id(2)), /does not belong to guild/);
});

test("a dry run goes through even when confirmation is required", async () => {
  const context = {
    client: { application: { id: "0" }, user: { id: "0" }, guilds: { cache: new Map() }, rest: {} },
    config: { readOnly: false, maxOutputChars: 50_000, requireConfirm: true },
    resolve: {},
    cache: new ResultCache(0),
    logger: createLogger("silent"),
    metrics: new Metrics(),
  };
  const mcp = await connectTo(createServer(context).server);
  const dry = await mcp.callTool({ name: "ban_members_bulk", arguments: { user_ids: [id(7)], dry_run: true } });
  assert.match(dry.content[0].text, /would_ban/);
  const real = await mcp.callTool({ name: "ban_members_bulk", arguments: { user_ids: [id(7)] } });
  assert.match(real.content[0].text, /Confirmation required/);
});

test("searching for permissions finds the tool that sets them", async () => {
  const mcp = await connectTo(lazyServer().server);
  const names = (await search(mcp, { query: "permissions", load: false })).matches.map((match) => match.name);
  assert.ok(names.includes("set_channel_permissions"));
  const forum = (await search(mcp, { query: "forum tags", load: false })).matches.map((match) => match.name);
  assert.ok(forum.slice(0, 2).every((name) => name.includes("forum")));
  assert.ok(!forum.includes("edit_stage_instance"));
});

test("a failed batch keeps Discord's details and says what was undone", async () => {
  const { rolledBack, partiallyApplied } = await import("../dist/rollback.js");
  const rejected = new DiscordAPIError(
    { code: 50035, message: "Invalid Form Body", errors: { name: { _errors: [{ message: "Too long." }] } } },
    50035,
    400,
    "POST",
    "https://discord.com/api/v10/guilds/1/channels",
    {},
  );
  assert.match(rolledBack(rejected, 2, 3, "channels").message, /name: Too long[\s\S]*removed 2 of 3 channels/);
  assert.match(
    partiallyApplied(rejected, "3 channels created", "Nothing was rolled back.").message,
    /Already applied and kept: 3 channels created/,
  );
});
