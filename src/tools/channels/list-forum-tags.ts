import { ChannelType } from "discord.js";
import type { ToolContext } from "../../context.js";
import { channelRef } from "../../schemas.js";
import { defineTool, ToolError } from "../../tooling.js";

export const listForumTagsTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "list_forum_tags",
    title: "List forum tags",
    description: "List the tags that can be applied to posts of a forum channel.",
    access: "read",
    input: { channel_id: channelRef },
    handler: async ({ channel_id }) => {
      const channel = await resolve.channel(channel_id);
      if (channel.type !== ChannelType.GuildForum) throw new ToolError(`${channel.name} is not a forum channel.`);
      return channel.availableTags.map((tag) => ({
        id: tag.id,
        name: tag.name,
        moderated: tag.moderated,
        emoji: tag.emoji?.name ?? null,
      }));
    },
  });
