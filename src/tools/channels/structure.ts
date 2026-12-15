import { ChannelType, type ForumChannel, type Guild, type GuildBasedChannel } from "discord.js";
import { serializeChannel } from "../../serializers.js";
import { ToolError } from "../../tooling.js";
import { CHANNEL_KINDS, type ChannelKind } from "./channel-kinds.js";
import { applyForumSettings, type ForumSettings } from "./forum.js";
import { assertCommunityIfNeeded, describeSetup, type OverwriteInput, resolveOverwrites } from "./shared.js";

interface ChannelRequest {
  name: string;
  kind: ChannelKind;
  topic?: string;
  nsfw?: boolean;
  slowmode_seconds?: number;
  bitrate?: number;
  user_limit?: number;
  permissions?: OverwriteInput[];
  forum?: ForumSettings;
}

export interface CategoryRequest {
  name?: string;
  category_id?: string;
  permissions?: OverwriteInput[];
  channels: ChannelRequest[];
}

type Overwrites = ReturnType<typeof resolveOverwrites>;

export interface StructurePlan {
  readonly categories: readonly (CategoryRequest & {
    overwrites: Overwrites;
    channels: (ChannelRequest & { overwrites: Overwrites })[];
  })[];
}

/** Validates a whole request (roles, kinds, existing categories) so a bad request creates nothing. */
export function planStructure(guild: Guild, categories: readonly CategoryRequest[]): StructurePlan {
  assertCommunityIfNeeded(
    guild,
    categories.flatMap((category) => category.channels.map((channel) => channel.kind)),
  );
  return {
    categories: categories.map((category) => {
      if (!category.name && !category.category_id) {
        throw new ToolError("Each category needs a name (new) or a category_id (existing).");
      }
      if (category.category_id && guild.channels.cache.get(category.category_id)?.type !== ChannelType.GuildCategory) {
        throw new ToolError(`category_id ${category.category_id} is not a category of this guild.`);
      }
      return {
        ...category,
        overwrites: resolveOverwrites(guild, category.permissions),
        channels: category.channels.map((channel) => ({
          ...channel,
          overwrites: resolveOverwrites(guild, channel.permissions),
        })),
      };
    }),
  };
}

/** Creates what the plan describes, recording every created id in `created` so it can be rolled back. */
export async function buildStructure(guild: Guild, plan: StructurePlan, created: string[], reason: string | undefined) {
  const result = [];
  for (const category of plan.categories) {
    let parent: GuildBasedChannel | undefined = category.category_id
      ? guild.channels.cache.get(category.category_id)
      : undefined;
    if (!parent) {
      parent = await guild.channels.create({
        name: category.name ?? "",
        type: ChannelType.GuildCategory,
        permissionOverwrites: category.overwrites,
        reason,
      });
      created.push(parent.id);
    }
    const channels = [];
    for (const spec of category.channels) channels.push(await buildChannel(guild, parent.id, spec, created, reason));
    result.push({ category: serializeChannel(parent), channels });
  }
  return result;
}

async function buildChannel(
  guild: Guild,
  parentId: string,
  spec: StructurePlan["categories"][number]["channels"][number],
  created: string[],
  reason: string | undefined,
) {
  const channel = await guild.channels.create({
    name: spec.name,
    type: CHANNEL_KINDS[spec.kind],
    topic: spec.topic,
    nsfw: spec.nsfw,
    bitrate: spec.bitrate,
    parent: parentId,
    rateLimitPerUser: spec.slowmode_seconds,
    userLimit: spec.user_limit,
    permissionOverwrites: spec.overwrites,
    reason,
  });
  created.push(channel.id);
  if (channel.type !== ChannelType.GuildForum) return serializeChannel(channel);
  const setup = await applyForumSettings(guild, channel as ForumChannel, spec.forum ?? {}, reason);
  return { ...serializeChannel(channel), forum_setup: describeSetup(setup) };
}

/** Deletes what a failed request created (newest first) and reports how much could be removed. */
export async function rollBackStructure(guild: Guild, created: string[], error: unknown, reason: string | undefined) {
  let removed = 0;
  for (const id of [...created].reverse()) {
    removed += await guild.channels.delete(id, reason).then(
      () => 1,
      () => 0,
    );
  }
  const message = error instanceof Error ? error.message : String(error);
  throw new ToolError(`Creation failed: ${message}. Rolled back ${removed} of ${created.length} created channels.`);
}
