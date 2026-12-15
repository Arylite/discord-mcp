import { ChannelType, type ForumChannel } from "discord.js";
import type { ToolContext } from "../../context.js";
import { channelRef } from "../../schemas.js";
import { serializeChannel } from "../../serializers.js";
import { defineTool } from "../../tooling.js";
import { forumChecklist } from "./forum.js";
import { describeSetup } from "./shared.js";

export const getChannelTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "get_channel",
    title: "Get channel",
    description:
      "Get details about a single channel. For forums it also reports the setup checklist (permissions, guidelines, tags, default reaction, first post) and what is still missing.",
    access: "read",
    untrusted: true,
    input: { channel_id: channelRef },
    handler: async ({ channel_id }) => {
      const channel = await resolve.channel(channel_id);
      if (channel.type !== ChannelType.GuildForum) return serializeChannel(channel);
      const forum = channel as ForumChannel;
      return {
        ...serializeChannel(forum),
        tags: forum.availableTags.map((tag) => ({ id: tag.id, name: tag.name, moderated: tag.moderated })),
        default_reaction: forum.defaultReactionEmoji,
        forum_setup: describeSetup(forumChecklist(forum.guild, forum)),
      };
    },
  });
