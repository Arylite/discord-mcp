import { ChannelType, type GuildBasedChannel, type NonThreadGuildBasedChannel, PermissionsBitField } from "discord.js";
import { z } from "zod";
import type { ToolFactory } from "../context.js";
import { guildIdField, permissionName, reasonField, snowflake } from "../schemas.js";
import { serializeChannel } from "../serializers.js";
import { defineTool, ToolError } from "../tooling.js";

const CHANNEL_KINDS = {
  text: ChannelType.GuildText,
  voice: ChannelType.GuildVoice,
  category: ChannelType.GuildCategory,
  announcement: ChannelType.GuildAnnouncement,
  forum: ChannelType.GuildForum,
  stage: ChannelType.GuildStageVoice,
} as const;

const channelKind = z.enum(
  Object.keys(CHANNEL_KINDS) as [keyof typeof CHANNEL_KINDS, ...(keyof typeof CHANNEL_KINDS)[]],
);

type PermissionOverwritable = Extract<GuildBasedChannel, { permissionOverwrites: unknown }>;

function assertPermissionOverwritable(channel: GuildBasedChannel): asserts channel is PermissionOverwritable {
  if (!("permissionOverwrites" in channel)) {
    throw new ToolError(`Channel ${channel.id} does not support permission overwrites.`);
  }
}

export const channelTools: ToolFactory = ({ resolve }) => [
  defineTool({
    name: "list_channels",
    title: "List channels",
    description: "List all channels of a guild (categories, text, voice, forums...), ordered by position.",
    access: "read",
    untrusted: true,
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => {
      // The gateway keeps every guild channel in cache, so this needs no API request.
      return [...resolve.guild(guild_id).channels.cache.values()]
        .filter((channel): channel is NonThreadGuildBasedChannel => !channel.isThread())
        .sort((a, b) => a.rawPosition - b.rawPosition)
        .map(serializeChannel);
    },
  }),

  defineTool({
    name: "get_channel",
    title: "Get channel",
    description: "Get details about a single channel.",
    access: "read",
    untrusted: true,
    input: { channel_id: snowflake },
    handler: async ({ channel_id }) => serializeChannel(await resolve.channel(channel_id)),
  }),

  defineTool({
    name: "create_channel",
    title: "Create channel",
    description:
      "Create a channel. Use kind 'category' to create a category, then pass its id as parent_id to place channels in it.",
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
      reason: reasonField,
    },
    handler: async ({ guild_id, kind, slowmode_seconds, user_limit, parent_id, ...rest }) => {
      const channel = await resolve.guild(guild_id).channels.create({
        ...rest,
        type: CHANNEL_KINDS[kind],
        parent: parent_id,
        rateLimitPerUser: slowmode_seconds,
        userLimit: user_limit,
      });
      return serializeChannel(channel);
    },
  }),

  defineTool({
    name: "edit_channel",
    title: "Edit channel",
    description:
      "Edit a channel: rename it, change its topic, move it to another category (parent_id, null to remove), reorder it, set slowmode.",
    access: "write",
    input: {
      channel_id: snowflake,
      name: z.string().min(1).max(100).optional(),
      topic: z.string().max(1024).nullable().optional(),
      nsfw: z.boolean().optional(),
      parent_id: snowflake.nullable().optional(),
      position: z.number().int().min(0).optional(),
      slowmode_seconds: z.number().int().min(0).max(21600).optional(),
      reason: reasonField,
    },
    handler: async ({ channel_id, slowmode_seconds, parent_id, ...rest }) => {
      const channel = await resolve.channel(channel_id);
      const edited = await channel.edit({ ...rest, parent: parent_id, rateLimitPerUser: slowmode_seconds });
      return serializeChannel(edited);
    },
  }),

  defineTool({
    name: "delete_channel",
    title: "Delete channel",
    description: "Permanently delete a channel (or category). This cannot be undone.",
    access: "destructive",
    input: { channel_id: snowflake, reason: reasonField },
    handler: async ({ channel_id, reason }) => {
      const channel = await resolve.channel(channel_id);
      await channel.delete(reason);
      return `Deleted channel ${channel.name} (${channel.id}).`;
    },
  }),

  defineTool({
    name: "set_channel_permissions",
    title: "Set channel permissions",
    description:
      "Create or update a permission overwrite for a role or member on a channel. Listed permissions are explicitly allowed or denied; others are left unchanged. To target @everyone, use the guild id as the role id.",
    access: "write",
    input: {
      channel_id: snowflake,
      target_type: z.enum(["role", "member"]),
      target_id: snowflake,
      allow: z.array(permissionName).optional(),
      deny: z.array(permissionName).optional(),
      reason: reasonField,
    },
    handler: async ({ channel_id, target_type, target_id, allow = [], deny = [], reason }) => {
      const channel = await resolve.channel(channel_id);
      assertPermissionOverwritable(channel);
      const target =
        target_type === "role"
          ? await resolve.role(target_id, channel.guild.id)
          : await resolve.member(target_id, channel.guild.id);

      const overwrite: Record<string, boolean> = {};
      for (const name of allow) overwrite[name] = true;
      for (const name of deny) overwrite[name] = false;
      await channel.permissionOverwrites.edit(target, overwrite, { reason });
      return `Updated ${target_type} ${target_id} permissions on ${channel.name}.`;
    },
  }),

  defineTool({
    name: "remove_channel_permissions",
    title: "Remove channel permission overwrite",
    description: "Delete the permission overwrite of a role or member on a channel, restoring inherited permissions.",
    access: "write",
    input: { channel_id: snowflake, target_id: snowflake, reason: reasonField },
    handler: async ({ channel_id, target_id, reason }) => {
      const channel = await resolve.channel(channel_id);
      assertPermissionOverwritable(channel);
      await channel.permissionOverwrites.delete(target_id, reason);
      return `Removed overwrite ${target_id} from ${channel.name}.`;
    },
  }),

  defineTool({
    name: "list_channel_permissions",
    title: "List channel permission overwrites",
    description: "List the permission overwrites configured on a channel.",
    access: "read",
    input: { channel_id: snowflake },
    handler: async ({ channel_id }) => {
      const channel = await resolve.channel(channel_id);
      assertPermissionOverwritable(channel);
      return channel.permissionOverwrites.cache.map((overwrite) => ({
        target_id: overwrite.id,
        target_type: overwrite.type === 0 ? "role" : "member",
        allow: new PermissionsBitField(overwrite.allow).toArray(),
        deny: new PermissionsBitField(overwrite.deny).toArray(),
      }));
    },
  }),

  defineTool({
    name: "create_channel_structure",
    title: "Create categories with channels",
    description:
      "Scaffold several categories and their channels in one call (e.g. to set up a whole server layout). Channels are created in order.",
    access: "write",
    input: {
      guild_id: guildIdField,
      categories: z
        .array(
          z.object({
            name: z.string().min(1).max(100),
            channels: z
              .array(
                z.object({
                  name: z.string().min(1).max(100),
                  kind: channelKind.default("text"),
                  topic: z.string().max(1024).optional(),
                  nsfw: z.boolean().optional(),
                }),
              )
              .max(50),
          }),
        )
        .min(1)
        .max(20),
      reason: reasonField,
    },
    handler: async ({ guild_id, categories, reason }) => {
      const guild = resolve.guild(guild_id);
      const created = [];
      for (const category of categories) {
        const parent = await guild.channels.create({ name: category.name, type: ChannelType.GuildCategory, reason });
        const children = [];
        for (const { kind, ...channel } of category.channels) {
          children.push(
            serializeChannel(
              await guild.channels.create({ ...channel, type: CHANNEL_KINDS[kind], parent: parent.id, reason }),
            ),
          );
        }
        created.push({ category: serializeChannel(parent), channels: children });
      }
      return created;
    },
  }),

  defineTool({
    name: "clone_channel",
    title: "Clone channel",
    description: "Duplicate a channel with its settings and permission overwrites.",
    access: "write",
    input: { channel_id: snowflake, name: z.string().min(1).max(100).optional(), reason: reasonField },
    handler: async ({ channel_id, name, reason }) => {
      const channel = await resolve.channel(channel_id);
      if (channel.isThread()) throw new ToolError("Threads cannot be cloned.");
      return serializeChannel(await channel.clone({ name, reason }));
    },
  }),

  defineTool({
    name: "reorder_channels",
    title: "Reorder channels",
    description: "Set the position (and optionally the category) of several channels at once.",
    access: "write",
    input: {
      guild_id: guildIdField,
      positions: z
        .array(
          z.object({
            channel_id: snowflake,
            position: z.number().int().min(0),
            parent_id: snowflake.nullable().optional().describe("Move to this category, null for none."),
          }),
        )
        .min(1)
        .max(200),
    },
    handler: async ({ guild_id, positions }) => {
      await resolve.guild(guild_id).channels.setPositions(
        positions.map((entry) => ({
          channel: entry.channel_id,
          position: entry.position,
          parent: entry.parent_id,
        })),
      );
      return `Reordered ${positions.length} channels.`;
    },
  }),

  defineTool({
    name: "lock_channel",
    title: "Lock channel",
    description: "Prevent @everyone from sending messages, adding reactions or writing in threads in a channel.",
    access: "write",
    input: { channel_id: snowflake, reason: reasonField },
    handler: async ({ channel_id, reason }) => {
      const channel = await resolve.channel(channel_id);
      assertPermissionOverwritable(channel);
      await channel.permissionOverwrites.edit(
        channel.guild.roles.everyone,
        { SendMessages: false, AddReactions: false, SendMessagesInThreads: false },
        { reason },
      );
      return `Locked ${channel.name}.`;
    },
  }),

  defineTool({
    name: "unlock_channel",
    title: "Unlock channel",
    description: "Undo lock_channel: @everyone goes back to the inherited permissions for messages and reactions.",
    access: "write",
    input: { channel_id: snowflake, reason: reasonField },
    handler: async ({ channel_id, reason }) => {
      const channel = await resolve.channel(channel_id);
      assertPermissionOverwritable(channel);
      await channel.permissionOverwrites.edit(
        channel.guild.roles.everyone,
        { SendMessages: null, AddReactions: null, SendMessagesInThreads: null },
        { reason },
      );
      return `Unlocked ${channel.name}.`;
    },
  }),

  defineTool({
    name: "list_forum_tags",
    title: "List forum tags",
    description: "List the tags that can be applied to posts of a forum channel.",
    access: "read",
    input: { channel_id: snowflake },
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
  }),

  defineTool({
    name: "set_forum_tags",
    title: "Set forum tags",
    description:
      "Replace the tags of a forum channel. Pass the id of existing tags to keep them (and their use on posts); tags without id are created; omitted tags are deleted.",
    access: "destructive",
    input: {
      channel_id: snowflake,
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
  }),
];
