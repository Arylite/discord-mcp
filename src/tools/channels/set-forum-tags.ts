import { ChannelType } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { channelRef, reasonField, snowflake } from "../../schemas.js";
import { defineTool, ToolError } from "../../tooling.js";

export const setForumTagsTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "set_forum_tags",
    title: "Set forum tags",
    description:
      "Replace the tags of a forum channel. Pass the id of existing tags to keep them (and their use on posts); tags without id are created; omitted tags are deleted.",
    access: "destructive",
    input: {
      channel_id: channelRef,
      tags: z
        .array(
          z.object({
            id: snowflake.optional(),
            name: z.string().min(1).max(20),
            moderated: z.boolean().optional(),
            emoji: z.string().optional().describe("Unicode emoji."),
          }),
        )
        .max(20),
      reason: reasonField,
    },
    handler: async ({ channel_id, tags, reason }) => {
      const channel = await resolve.channel(channel_id);
      if (channel.type !== ChannelType.GuildForum) throw new ToolError(`${channel.name} is not a forum channel.`);
      const updated = await channel.setAvailableTags(
        tags.map((tag) => ({
          id: tag.id,
          name: tag.name,
          moderated: tag.moderated,
          emoji: tag.emoji ? { id: null, name: tag.emoji } : null,
        })),
        reason,
      );
      return updated.availableTags.map((tag) => ({ id: tag.id, name: tag.name }));
    },
  });
