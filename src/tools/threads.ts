import { type AnyThreadChannel, ChannelType } from "discord.js";
import { z } from "zod";
import type { ToolFactory } from "../context.js";
import { guildIdField, reasonField, snowflake } from "../schemas.js";
import { defineTool, ToolError } from "../tooling.js";

const autoArchiveMinutes = z
  .union([z.literal(60), z.literal(1440), z.literal(4320), z.literal(10080)])
  .optional()
  .describe("Inactivity before the thread auto-archives: 60, 1440, 4320 or 10080 minutes.");

export const threadTools: ToolFactory = ({ resolve }) => [
  defineTool({
    name: "create_thread",
    title: "Create thread",
    description:
      "Create a thread in a text/announcement channel (optionally from an existing message), or a post in a forum channel (content is then required).",
    access: "write",
    input: {
      channel_id: snowflake,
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
  }),

  defineTool({
    name: "list_active_threads",
    title: "List active threads",
    description: "List all non-archived threads of a guild.",
    access: "read",
    untrusted: true,
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => {
      const { threads } = await resolve.guild(guild_id).channels.fetchActiveThreads();
      return threads.map((thread) => ({
        id: thread.id,
        name: thread.name,
        parent_id: thread.parentId,
        locked: thread.locked,
        message_count: thread.messageCount,
      }));
    },
  }),

  defineTool({
    name: "edit_thread",
    title: "Edit thread",
    description: "Rename, archive/unarchive or lock/unlock a thread.",
    access: "write",
    input: {
      thread_id: snowflake,
      name: z.string().min(1).max(100).optional(),
      archived: z.boolean().optional(),
      locked: z.boolean().optional(),
      reason: reasonField,
    },
    handler: async ({ thread_id, ...changes }) => {
      const thread = await resolve.channel(thread_id);
      if (!thread.isThread()) throw new ToolError(`Channel ${thread_id} is not a thread.`);
      const edited = await thread.edit(changes);
      return { id: edited.id, name: edited.name, archived: edited.archived, locked: edited.locked };
    },
  }),

  defineTool({
    name: "list_archived_threads",
    title: "List archived threads",
    description: "List archived threads of a text, announcement or forum channel.",
    access: "read",
    input: {
      channel_id: snowflake,
      type: z.enum(["public", "private"]).default("public").describe("Private requires Manage Threads."),
      limit: z.number().int().min(1).max(100).default(50),
    },
    handler: async ({ channel_id, type, limit }) => {
      const channel = await resolve.channel(channel_id);
      if (!("threads" in channel) || !("fetchArchived" in channel.threads)) {
        throw new ToolError(`Channel ${channel.name} cannot contain threads.`);
      }
      const { threads, hasMore } = await channel.threads.fetchArchived({ type, limit });
      return {
        has_more: hasMore,
        threads: threads.map((thread) => ({ id: thread.id, name: thread.name, locked: thread.locked })),
      };
    },
  }),

  defineTool({
    name: "join_thread",
    title: "Join thread",
    description: "Make the bot join a thread so it receives its events and can post in it.",
    access: "write",
    input: { thread_id: snowflake },
    handler: async ({ thread_id }) => {
      const thread = await resolve.channel(thread_id);
      if (!thread.isThread()) throw new ToolError(`Channel ${thread_id} is not a thread.`);
      await thread.join();
      return `Joined thread ${thread.name}.`;
    },
  }),

  defineTool({
    name: "list_thread_members",
    title: "List thread members",
    description: "List the members of a thread. Requires the Server Members privileged intent.",
    access: "read",
    input: { thread_id: snowflake },
    handler: async ({ thread_id }) => {
      const thread = await resolve.channel(thread_id);
      if (!thread.isThread()) throw new ToolError(`Channel ${thread_id} is not a thread.`);
      return (await thread.members.fetch()).map((member) => ({
        user_id: member.id,
        joined_at: member.joinedAt?.toISOString() ?? null,
      }));
    },
  }),

  defineTool({
    name: "add_thread_member",
    title: "Add member to thread",
    description: "Add a user to a thread.",
    access: "write",
    input: { thread_id: snowflake, user_id: snowflake, reason: reasonField },
    handler: async ({ thread_id, user_id, reason }) => {
      const thread = await resolve.channel(thread_id);
      if (!thread.isThread()) throw new ToolError(`Channel ${thread_id} is not a thread.`);
      await thread.members.add(user_id, reason);
      return `Added ${user_id} to ${thread.name}.`;
    },
  }),

  defineTool({
    name: "remove_thread_member",
    title: "Remove member from thread",
    description: "Remove a user from a thread.",
    access: "write",
    input: { thread_id: snowflake, user_id: snowflake, reason: reasonField },
    handler: async ({ thread_id, user_id, reason }) => {
      const thread = await resolve.channel(thread_id);
      if (!thread.isThread()) throw new ToolError(`Channel ${thread_id} is not a thread.`);
      await thread.members.remove(user_id, reason);
      return `Removed ${user_id} from ${thread.name}.`;
    },
  }),
];
