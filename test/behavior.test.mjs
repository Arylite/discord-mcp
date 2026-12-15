import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { ChannelType, Collection, DiscordAPIError, OverwriteType } from "discord.js";
import { GuildAllowlist, guardRest } from "../dist/access.js";
import { ResultCache } from "../dist/cache.js";
import { rankTools } from "../dist/catalog.js";
import { MEMBER_DEPENDENT_TOOLS } from "../dist/invalidation.js";
import { createLogger } from "../dist/logger.js";
import { isNonPublicAddress, urlToDataUri } from "../dist/media.js";
import { Metrics } from "../dist/metrics.js";
import { formatResult } from "../dist/output.js";
import { Resolvers } from "../dist/resolvers.js";
import { createServer } from "../dist/server.js";
import { describeError } from "../dist/tooling.js";
import { planLayout } from "../dist/tools/builder/layout/plan.js";
import { copyPermissions } from "../dist/tools/channels/copy-permissions.js";
import { applyChannelOrder } from "../dist/tools/channels/order.js";
import { applyPermissionChanges } from "../dist/tools/channels/permission-changes.js";
import { resolveOverwrites } from "../dist/tools/channels/shared.js";
import { planStructure } from "../dist/tools/channels/structure.js";
import { childrenOf } from "../dist/tools/channels/sync.js";
import { changeRoleForMembers } from "../dist/tools/roles/bulk-role.js";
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
    /No role named "Ghost"/,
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

test("overwrites carry their type, and a role name shared by two roles is an error", () => {
  const role = (n, name) => ({ id: id(n), name });
  const guild = fakeGuild([], { roles: [role(40, "Mod"), role(41, "Twin"), role(42, "twin")] });
  const [byName, byMember] = resolveOverwrites(guild, [
    { role: "mod", allow: ["ViewChannel"] },
    { member_id: id(50), deny: ["SendMessages"] },
  ]);
  assert.equal(byName.id, id(40));
  assert.equal(byName.type, OverwriteType.Role);
  assert.equal(byMember.type, OverwriteType.Member);
  assert.throws(() => resolveOverwrites(guild, [{ role: "Twin" }]), /Several roles are named/);
  assert.throws(
    () => resolveOverwrites(guild, [{ role: "Mod", allow: ["ViewChannel"], deny: ["ViewChannel"] }]),
    /both allowed and denied/,
  );
});

test("permission changes are merged and sent as one edit per channel", async () => {
  const everyone = id(1);
  const edits = [];
  const channel = (n, overwrites) => {
    const entry = fakeChannel(n, ChannelType.GuildText, null, overwrites);
    entry.edit = async (data) => edits.push({ name: entry.name, data });
    return entry;
  };
  const roleOverwrite = (target, allow, deny) => ({
    id: target,
    type: 0,
    allow: { bitfield: allow },
    deny: { bitfield: deny },
  });
  const a = channel(60, [roleOverwrite(everyone, 0n, 1024n)]);
  const b = channel(61, [roleOverwrite(everyone, 0n, 3072n), roleOverwrite(id(70), 1024n, 0n)]);
  const guild = fakeGuild([a, b], { roles: [{ id: id(70), name: "Staff" }] });
  const result = await applyPermissionChanges(
    [a, b],
    [
      { role: "Staff", allow: ["ViewChannel"] },
      { role: "@everyone", deny: ["ViewChannel"] },
    ],
    { includeCustom: false, dryRun: false, reason: undefined },
  );
  assert.deepEqual(result.written, [a.name]);
  assert.deepEqual(result.already_as_requested, [b.name]);
  assert.equal(edits.length, 1);
  const sent = edits[0].data.permissionOverwrites;
  assert.deepEqual(
    sent.map((o) => [o.id, o.type, o.allow, o.deny]),
    [
      [everyone, 0, 0n, 1024n],
      [id(70), 0, 1024n, 0n],
    ],
  );
  assert.ok(guild);
});

test("a category's overwrites are sent one by one so Discord can carry them to synced channels", async () => {
  const calls = [];
  const category = fakeChannel(80, ChannelType.GuildCategory, null, [
    { id: id(1), type: 0, allow: { bitfield: 0n }, deny: { bitfield: 1024n } },
    { id: id(71), type: 0, allow: { bitfield: 1024n }, deny: { bitfield: 0n } },
  ]);
  category.permissionOverwrites.edit = async (target, values, options) =>
    calls.push(["edit", target, values.ViewChannel, options.type]);
  category.permissionOverwrites.delete = async (target) => calls.push(["delete", target]);
  category.edit = async () => assert.fail("a category must not be replaced as a whole list");
  fakeGuild([category], {
    roles: [
      { id: id(72), name: "Mods" },
      { id: id(71), name: "Old" },
    ],
  });
  await applyPermissionChanges(
    [category],
    [
      { role: "Mods", allow: ["ViewChannel"] },
      { role: id(71), reset: true },
    ],
    { includeCustom: false, dryRun: false, reason: undefined },
  );
  assert.deepEqual(calls, [
    ["delete", id(71)],
    ["edit", id(72), true, OverwriteType.Role],
  ]);
});

test("a category that fails halfway says what was already applied", async () => {
  const category = fakeChannel(81, ChannelType.GuildCategory);
  let calls = 0;
  category.permissionOverwrites.edit = async () => {
    if (++calls === 2) throw new Error("boom");
  };
  fakeGuild([category], {
    roles: [
      { id: id(73), name: "A" },
      { id: id(74), name: "B" },
      { id: id(75), name: "C" },
    ],
  });
  await assert.rejects(
    () =>
      applyPermissionChanges(
        [category],
        [
          { role: "A", allow: ["ViewChannel"] },
          { role: "B", allow: ["ViewChannel"] },
          { role: "C", allow: ["ViewChannel"] },
        ],
        { includeCustom: false, dryRun: false, reason: undefined },
      ),
    /Partly applied: 1 of 3/,
  );
});

test("search_tools names the requested tools that do not exist", async () => {
  const mcp = await connectTo(lazyServer().server);
  const result = await search(mcp, { names: ["set_channel_permissions", "no_such_tool"], load: false });
  assert.deepEqual(result.unknown_names, ["no_such_tool"]);
});

test("a layout role written with a leading @ matches the role", async () => {
  const { roleKey } = await import("../dist/tools/builder/layout/role-key.js");
  assert.equal(roleKey("@Mods"), "mods");
  assert.equal(roleKey("@everyone"), "@everyone");
  assert.equal(roleKey("@Everyone"), "@everyone");
});

test("reorder_channels sends at most one category change per request", async () => {
  const catA = fakeChannel(90, ChannelType.GuildCategory);
  const catB = fakeChannel(91, ChannelType.GuildCategory);
  const one = fakeChannel(92, ChannelType.GuildText, catA.id);
  const two = fakeChannel(93, ChannelType.GuildText, catA.id);
  const stay = fakeChannel(94, ChannelType.GuildText, catB.id);
  const guild = fakeGuild([catA, catB, one, two, stay]);
  const requests = [];
  guild.channels.fetch = async () => guild.channels.cache;
  for (const channel of guild.channels.cache.values()) {
    channel.guildId = guild.id;
    channel.isDMBased = () => false;
  }
  guild.channels.setPositions = async (list) => requests.push(list);
  const client = {
    guilds: { cache: new Map([[guild.id, guild]]) },
    channels: { fetch: async (ref) => guild.channels.cache.get(ref) ?? null },
  };
  await applyChannelOrder(
    new Resolvers(client, undefined),
    guild,
    [{ category: catB.id, channels: [stay.id, one.id, two.id] }],
    undefined,
  );
  const withParent = requests.filter((list) => list.some((entry) => entry.parent !== undefined));
  assert.equal(withParent.length, 2);
  assert.ok(withParent.every((list) => list.length === 1));
  assert.ok(requests.at(-1).every((entry) => entry.parent === undefined));
});

test("addresses that are not public are recognised, including hidden IPv4 forms", () => {
  for (const address of [
    "127.0.0.1",
    "10.1.2.3",
    "172.16.0.1",
    "192.168.1.1",
    "169.254.169.254",
    "100.64.0.1",
    "0.0.0.0",
    "::1",
    "::",
    "fe80::1",
    "fd00::1",
    "::ffff:7f00:1",
    "::ffff:10.0.0.1",
    "64:ff9b::a00:1",
    "2002:7f00:1::",
    "224.0.0.1",
  ]) {
    assert.ok(isNonPublicAddress(address), address);
  }
  for (const address of ["8.8.8.8", "1.1.1.1", "93.184.216.34", "2606:4700:4700::1111", "::ffff:808:808"]) {
    assert.ok(!isNonPublicAddress(address), address);
  }
});

test("downloads refuse local and private URLs before connecting", async () => {
  for (const url of [
    "http://localhost/a.png",
    "http://127.0.0.1/a.png",
    "http://[::ffff:7f00:1]/a.png",
    "http://100.64.0.1/a",
    "ftp://example.com/a",
    "http://intranet.local/a",
  ]) {
    await assert.rejects(() => urlToDataUri(url), /private|Only http/, url);
  }
});

test("large objects are cut inside their biggest list and stay valid JSON", () => {
  const value = {
    name: "layout",
    categories: Array.from({ length: 200 }, (_, n) => ({ name: `category-${n}`, channels: [] })),
  };
  const text = formatResult(value, 2000);
  assert.ok(text.length <= 2000);
  const parsed = JSON.parse(text);
  assert.equal(parsed.name, "layout");
  assert.ok(parsed.categories.length < 200 && parsed.categories.length > 0);
  assert.match(parsed.truncated, /categories: showing \d+ of 200/);
});

test("the allowlist also covers application commands, leaving a guild and changing an invite", async () => {
  const sent = [];
  const rest = {
    request: async (options) => {
      sent.push(options);
      return { guild: { id: id(5) } };
    },
  };
  guardRest({ rest, channels: { cache: new Map() } }, new GuildAllowlist([id(2)]));
  const call = (fullRoute, method = "GET") => rest.request({ fullRoute, method });
  await assert.rejects(() => call(`/applications/${id(9)}/guilds/${id(5)}/commands`), /not allowed/);
  await assert.rejects(() => call(`/users/@me/guilds/${id(5)}`, "DELETE"), /not allowed/);
  await assert.rejects(() => call("/invites/abc123", "DELETE"), /not allowed/);
  await call("/invites/abc123", "GET");
  await call(`/applications/${id(9)}/guilds/${id(2)}/commands`);
});

test("member events only drop the cached reads that depend on members", async () => {
  const cache = new ResultCache(60_000);
  for (const name of ["list_members", "list_channels", "get_role_member_counts", "list_roles"]) {
    await cache.getOrCompute(`${name}:{}`, 60_000, async () => name);
  }
  cache.clearTools(MEMBER_DEPENDENT_TOOLS);
  assert.equal(cache.stats().entries, 1);
  assert.equal(await cache.getOrCompute("list_channels:{}", 60_000, async () => "new"), "list_channels");
});

test("search finds the tool people mean with their own words", () => {
  const entries = [
    "edit_guild",
    "get_audit_log",
    "list_channel_permissions",
    "create_emoji",
    "ban_member",
    "get_guild_info",
    "edit_channel",
    "set_forum_tags",
    "list_forum_tags",
    "edit_stage_instance",
  ].map((name) => ({
    tool: { name, title: name.replaceAll("_", " "), description: "", args: [], access: "read" },
    toolset: "core",
    summary: "",
  }));
  const top = (query) => rankTools(entries, query, 3).map((entry) => entry.tool.name);
  assert.equal(top("change server icon")[0], "edit_guild");
  assert.equal(top("who deleted this message")[0], "get_audit_log");
  assert.ok(top("who can see this channel").includes("list_channel_permissions"));
  assert.ok(top("rename a category").includes("edit_channel"));
  assert.ok(!top("forum tags").includes("edit_stage_instance"));
});

test("copy_channel_permissions replaces exactly, or merges, onto the targets", async () => {
  const role = (n) => ({ id: id(n), name: `Role ${n}` });
  const source = fakeChannel(100, ChannelType.GuildText, null, [
    overwrite(id(1), 0n, 1024n),
    overwrite(id(76), 1024n, 0n),
  ]);
  const makeTarget = (n) => {
    const channel = fakeChannel(n, ChannelType.GuildText, null, [
      overwrite(id(1), 2048n, 0n),
      overwrite(id(77), 1024n, 0n),
    ]);
    channel.edit = async (data) => {
      channel.sent = data.permissionOverwrites.map((o) => [o.id, o.allow, o.deny]);
    };
    return channel;
  };
  const replaced = makeTarget(101);
  const merged = makeTarget(102);
  fakeGuild([source, replaced, merged], { roles: [{ id: id(1), name: "@everyone" }, role(76), role(77)] });
  await copyPermissions(source, [replaced], { mode: "replace", dryRun: false, reason: undefined });
  assert.deepEqual(replaced.sent, [
    [id(1), 0n, 1024n],
    [id(76), 1024n, 0n],
  ]);
  await copyPermissions(source, [merged], { mode: "merge", dryRun: false, reason: undefined });
  assert.deepEqual(merged.sent, [
    [id(1), 0n, 1024n],
    [id(77), 1024n, 0n],
    [id(76), 1024n, 0n],
  ]);
});

test("a role can be given to many members, reporting each one", async () => {
  const added = [];
  const members = {
    [id(80)]: { roles: { cache: new Map(), add: async (_r) => added.push(id(80)) } },
    [id(81)]: { roles: { cache: new Map([[id(90), {}]]), add: async () => assert.fail("already has it") } },
  };
  const resolve = { member: async (userId) => members[userId] ?? Promise.reject(new Error("Unknown Member")) };
  const result = await changeRoleForMembers(
    resolve,
    undefined,
    { id: id(90) },
    [id(80), id(81), id(82), id(80)],
    "add",
    { dryRun: false, reason: undefined },
  );
  assert.deepEqual(result.changed, [id(80)]);
  assert.deepEqual(result.already, [id(81)]);
  assert.equal(result.failed.length, 1);
  assert.equal(added.length, 1);
});
