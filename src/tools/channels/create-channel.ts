import { ChannelType, type ForumChannel } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { partiallyApplied } from "../../rollback.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { serializeChannel } from "../../serializers.js";
import { defineTool, ToolError } from "../../tooling.js";
import { CHANNEL_KINDS, channelKind } from "./channel-kinds.js";
import { applyForumSettings } from "./forum.js";
import { assertCommunityIfNeeded, channelDetails, describeSetup, resolveOverwrites } from "./shared.js";

export const createChannelTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "create_channel",
    title: "Create channel",
    description:
      "Create a channel. Use kind 'category' to create a category, then pass its id as parent_id to place channels in it. A forum is only useful when complete: pass forum with guidelines, tags, a default reaction and a first post (the reply lists anything still missing, and you should finish those items).",
    access: "write",
    input: {
      guild_id: guildIdField,
      name: z.string().min(1).max(100),
      kind: channelKind.default("text"),
      parent_id: snowflake.optional().describe("Category to create the channel in."),
      topic: z.string().max(1024).optional().describe("Topic (text, announcement and forum channels)."),
      nsfw: z.boolean().optional(),
      slowmode_seconds: z.number().int().min(0).max(21600).optional(),
      bitrate: z.number().int().min(8000).optional().describe("Voice channels only, in bits per second."),
      user_limit: z.number().int().min(0).max(99).optional().describe("Voice channels only."),
      permissions: channelDetails.permissions,
      forum: channelDetails.forum,
      reason: reasonField,
    },
    handler: async ({ guild_id, kind, slowmode_seconds, user_limit, parent_id, permissions, forum, ...rest }) => {
      if (forum && kind !== "forum") throw new ToolError("The forum settings only apply to kind forum.");
      const guild = resolve.guild(guild_id);
      assertCommunityIfNeeded(guild, [kind]);
      const channel = await guild.channels.create({
        ...rest,
        type: CHANNEL_KINDS[kind],
        parent: parent_id,
        rateLimitPerUser: slowmode_seconds,
        userLimit: user_limit,
        permissionOverwrites: resolveOverwrites(guild, permissions),
      });
      if (channel.type !== ChannelType.GuildForum) return serializeChannel(channel);
      const setup = await applyForumSettings(guild, channel as ForumChannel, forum ?? {}, rest.reason).catch(
        (error) => {
          throw partiallyApplied(
            error,
            `forum channel #${channel.name} (${channel.id}) created`,
            "Fix the forum settings with edit_channel (forum).",
          );
        },
      );
      return { ...serializeChannel(channel), forum_setup: describeSetup(setup) };
    },
  });
