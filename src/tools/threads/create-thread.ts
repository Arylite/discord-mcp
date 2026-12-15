import { type AnyThreadChannel, ChannelType } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { channelRef, reasonField, snowflake } from "../../schemas.js";
import { defineTool, ToolError } from "../../tooling.js";
import { autoArchiveMinutes, resolveForumTags } from "./shared.js";

export const createThreadTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "create_thread",
    title: "Create thread",
    description:
      "Create a thread in a text/announcement channel (optionally from an existing message, or private), or a post in a forum channel (content is then required; applied_tags takes tag names or ids).",
    access: "write",
    input: {
      channel_id: channelRef,
      name: z.string().min(1).max(100),
      message_id: snowflake.optional().describe("Start the thread from this message (text channels only)."),
      content: z.string().max(2000).optional().describe("First message of a forum post."),
      applied_tags: z
        .array(z.string().min(1).max(100))
        .max(5)
        .optional()
        .describe("Forum posts: tag names or ids to apply."),
      private: z
        .boolean()
        .default(false)
        .describe("Text channels only: make a private thread (not started from a message)."),
      invitable: z.boolean().optional().describe("Private threads: let members who are not moderators invite others."),
      slowmode_seconds: z.number().int().min(0).max(21600).optional(),
      auto_archive_minutes: autoArchiveMinutes,
      reason: reasonField,
    },
    handler: async ({ channel_id, name, message_id, content, applied_tags, ...options }) => {
      const channel = await resolve.channel(channel_id);
      const { auto_archive_minutes, reason } = options;
      const common = {
        name,
        autoArchiveDuration: auto_archive_minutes,
        rateLimitPerUser: options.slowmode_seconds,
        reason,
      };

      const thread = await (async (): Promise<AnyThreadChannel> => {
        switch (channel.type) {
          case ChannelType.GuildForum:
            if (!content) throw new ToolError("content is required to create a forum post.");
            return channel.threads.create({
              ...common,
              message: { content },
              ...(applied_tags ? { appliedTags: resolveForumTags(channel, applied_tags) } : {}),
            });
          case ChannelType.GuildText:
          case ChannelType.GuildAnnouncement:
            if (message_id && options.private)
              throw new ToolError("A thread started from a message cannot be private.");
            return channel.threads.create({
              ...common,
              startMessage: message_id,
              ...(options.private ? { type: ChannelType.PrivateThread, invitable: options.invitable } : {}),
            } as never);
          default:
            throw new ToolError(`Channel ${channel.name} cannot contain threads.`);
        }
      })();
      return { id: thread.id, name: thread.name, parent_id: thread.parentId, url: thread.url };
    },
  });
