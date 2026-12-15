import { type AnyThreadChannel, ChannelType } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { channelRef, reasonField, snowflake } from "../../schemas.js";
import { defineTool, ToolError } from "../../tooling.js";
import { autoArchiveMinutes } from "./shared.js";

export const createThreadTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "create_thread",
    title: "Create thread",
    description:
      "Create a thread in a text/announcement channel (optionally from an existing message), or a post in a forum channel (content is then required).",
    access: "write",
    input: {
      channel_id: channelRef,
      name: z.string().min(1).max(100),
      message_id: snowflake.optional().describe("Start the thread from this message (text channels only)."),
      content: z.string().max(2000).optional().describe("First message of a forum post."),
      auto_archive_minutes: autoArchiveMinutes,
      reason: reasonField,
    },
    handler: async ({ channel_id, name, message_id, content, auto_archive_minutes, reason }) => {
      const channel = await resolve.channel(channel_id);
      const common = { name, autoArchiveDuration: auto_archive_minutes, reason };

      const thread = await (async (): Promise<AnyThreadChannel> => {
        switch (channel.type) {
          case ChannelType.GuildForum:
            if (!content) throw new ToolError("content is required to create a forum post.");
            return channel.threads.create({ ...common, message: { content } });
          case ChannelType.GuildText:
          case ChannelType.GuildAnnouncement:
            return channel.threads.create({ ...common, startMessage: message_id });
          default:
            throw new ToolError(`Channel ${channel.name} cannot contain threads.`);
        }
      })();
      return { id: thread.id, name: thread.name, parent_id: thread.parentId, url: thread.url };
    },
  });
