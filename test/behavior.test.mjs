import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { ChannelType, Collection, DiscordAPIError } from "discord.js";
import { Resolvers } from "../dist/resolvers.js";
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
