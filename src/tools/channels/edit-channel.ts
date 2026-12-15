import { ChannelType, type ForumChannel, VideoQualityMode } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { channelRef, reasonField, snowflake } from "../../schemas.js";
import { serializeChannel } from "../../serializers.js";
import { defineTool, ToolError } from "../../tooling.js";
import { CHANNEL_KINDS } from "./channel-kinds.js";
import { copyPermissions } from "./copy-permissions.js";
import { applyForumSettings, forumSettings } from "./forum.js";
import { assertCommunityIfNeeded, describeSetup } from "./shared.js";

export const editChannelTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "edit_channel",
    title: "Edit channel",
    description:
      "Edit a channel: rename it, change its topic, move it to another category (parent_id, null to remove), reorder it, set slowmode. Text and announcement channels can be converted into each other with type. Voice channels accept user_limit, bitrate, rtc_region and video_quality.",
    access: "write",
    input: {
      channel_id: channelRef,
      name: z.string().min(1).max(100).optional(),
      type: z
        .enum(["text", "announcement"])
        .optional()
        .describe("Convert between text and announcement (announcement needs the Community feature)."),
      topic: z.string().max(1024).nullable().optional(),
      nsfw: z.boolean().optional(),
      parent_id: snowflake.nullable().optional(),
      sync_permissions: z
        .boolean()
        .optional()
        .describe(
          "Give the channel exactly its category's overwrites again (re-sync). Applied after the move, if any.",
        ),
      position: z
        .number()
        .int()
        .min(0)
        .optional()
        .describe(
          "Position among the channels of the same kind in its category (text-like and voice-like channels are numbered separately; 0 = first).",
        ),
      slowmode_seconds: z.number().int().min(0).max(21600).optional(),
      user_limit: z.number().int().min(0).max(99).optional().describe("Voice and stage channels (0 = unlimited)."),
      bitrate: z.number().int().min(8000).optional().describe("Voice channels, in bits per second."),
      rtc_region: z.string().nullable().optional().describe("Voice region id, null for automatic."),
      video_quality: z.enum(["auto", "full"]).optional().describe("Voice channels."),
      forum: forumSettings
        .optional()
        .describe("Forum channels: change guidelines, tags, reaction, layout, or add a first post."),
      reason: reasonField,
    },
    handler: async ({
      channel_id,
      position,
      slowmode_seconds,
      parent_id,
      type,
      user_limit,
      rtc_region,
      video_quality,
      forum,
      sync_permissions,
      ...rest
    }) => {
      const channel = await resolve.channel(channel_id);
      if (forum && channel.type !== ChannelType.GuildForum)
        throw new ToolError("The forum settings only apply to forum channels.");
      if (type) assertCommunityIfNeeded(channel.guild, [type]);
      const edited = await channel.edit({
        ...rest,
        parent: parent_id,
        rateLimitPerUser: slowmode_seconds,
        type: type === undefined ? undefined : CHANNEL_KINDS[type],
        userLimit: user_limit,
        rtcRegion: rtc_region,
        videoQualityMode:
          video_quality === undefined ? undefined : VideoQualityMode[video_quality === "auto" ? "Auto" : "Full"],
      } as Parameters<typeof channel.edit>[0]);
      if (position !== undefined) {
        if (!("setPosition" in edited)) throw new ToolError("Threads have no position.");
        await edited.setPosition(position, { reason: rest.reason });
        const actual = (edited.guild.channels.cache.get(edited.id) as { position?: number } | undefined)?.position;
        if (actual !== position) {
          throw new ToolError(
            `The other changes were applied, but the channel is at position ${actual ?? "unknown"}, not ${position}. ` +
              "Position counts among the channels of the same category; use reorder_channels to set the whole order.",
          );
        }
      }
      if (sync_permissions) {
        const category = edited.parentId ? edited.guild.channels.cache.get(edited.parentId) : undefined;
        if (!category) throw new ToolError("The channel has no category to sync with. The other changes were applied.");
        await copyPermissions(category, [edited], { mode: "replace", dryRun: false, reason: rest.reason });
      }
      if (forum && edited.type === ChannelType.GuildForum) {
        const setup = await applyForumSettings(edited.guild, edited as ForumChannel, forum, rest.reason);
        return { ...serializeChannel(edited), forum_setup: describeSetup(setup) };
      }
      return serializeChannel(edited);
    },
  });
