import { z } from "zod";
import type { ToolFactory } from "../context.js";
import { guildIdField, reasonField, snowflake } from "../schemas.js";
import { serializeBan, serializeMember } from "../serializers.js";
import { defineTool } from "../tooling.js";

const MAX_TIMEOUT_MINUTES = 28 * 24 * 60;

export const memberTools: ToolFactory = ({ resolve }) => [
  defineTool({
    name: "list_members",
    title: "List members",
    description: "List guild members. Requires the Server Members privileged intent.",
    access: "read",
    untrusted: true,
    input: { guild_id: guildIdField, limit: z.number().int().min(1).max(1000).default(100) },
    handler: async ({ guild_id, limit }) => {
      const members = await resolve.guild(guild_id).members.fetch({ limit });
      return members.map(serializeMember);
    },
  }),

  defineTool({
    name: "search_members",
    title: "Search members",
    description: "Find members whose username or nickname starts with a query.",
    access: "read",
    untrusted: true,
    input: {
      guild_id: guildIdField,
      query: z.string().min(1).max(100),
      limit: z.number().int().min(1).max(100).default(10),
    },
    handler: async ({ guild_id, query, limit }) => {
      const members = await resolve.guild(guild_id).members.search({ query, limit });
      return members.map(serializeMember);
    },
  }),

  defineTool({
    name: "get_member",
    title: "Get member",
    description: "Get a guild member by user id, including roles and timeout status.",
    access: "read",
    untrusted: true,
    input: { guild_id: guildIdField, user_id: snowflake },
    handler: async ({ guild_id, user_id }) => serializeMember(await resolve.member(user_id, guild_id)),
  }),

  defineTool({
    name: "set_nickname",
    title: "Set nickname",
    description: "Change a member's nickname. Pass null to reset it.",
    access: "write",
    input: {
      guild_id: guildIdField,
      user_id: snowflake,
      nickname: z.string().max(32).nullable(),
      reason: reasonField,
    },
    handler: async ({ guild_id, user_id, nickname, reason }) => {
      const member = await resolve.member(user_id, guild_id);
      return serializeMember(await member.setNickname(nickname, reason));
    },
  }),

  defineTool({
    name: "timeout_member",
    title: "Timeout member",
    description: "Temporarily mute a member (cannot talk, react or join voice). Use 0 minutes to remove a timeout.",
    access: "destructive",
    input: {
      guild_id: guildIdField,
      user_id: snowflake,
      minutes: z.number().int().min(0).max(MAX_TIMEOUT_MINUTES),
      reason: reasonField,
    },
    handler: async ({ guild_id, user_id, minutes, reason }) => {
      const member = await resolve.member(user_id, guild_id);
      return serializeMember(await member.timeout(minutes === 0 ? null : minutes * 60_000, reason));
    },
  }),

  defineTool({
    name: "kick_member",
    title: "Kick member",
    description: "Remove a member from the guild. They can rejoin with an invite.",
    access: "destructive",
    input: { guild_id: guildIdField, user_id: snowflake, reason: reasonField },
    handler: async ({ guild_id, user_id, reason }) => {
      const member = await resolve.member(user_id, guild_id);
      await member.kick(reason);
      return `Kicked ${member.user.username} (${user_id}).`;
    },
  }),

  defineTool({
    name: "ban_member",
    title: "Ban user",
    description:
      "Ban a user from the guild, optionally deleting their recent messages. Works on users who already left.",
    access: "destructive",
    input: {
      guild_id: guildIdField,
      user_id: snowflake,
      delete_message_seconds: z
        .number()
        .int()
        .min(0)
        .max(7 * 24 * 3600)
        .optional()
        .describe("Delete messages sent in this many seconds before the ban (max 7 days)."),
      reason: reasonField,
    },
    handler: async ({ guild_id, user_id, delete_message_seconds, reason }) => {
      await resolve.guild(guild_id).members.ban(user_id, { deleteMessageSeconds: delete_message_seconds, reason });
      return `Banned user ${user_id}.`;
    },
  }),

  defineTool({
    name: "unban_member",
    title: "Unban user",
    description: "Lift a ban.",
    access: "write",
    input: { guild_id: guildIdField, user_id: snowflake, reason: reasonField },
    handler: async ({ guild_id, user_id, reason }) => {
      await resolve.guild(guild_id).members.unban(user_id, reason);
      return `Unbanned user ${user_id}.`;
    },
  }),

  defineTool({
    name: "list_bans",
    title: "List bans",
    description: "List banned users.",
    access: "read",
    input: { guild_id: guildIdField, limit: z.number().int().min(1).max(1000).default(100) },
    handler: async ({ guild_id, limit }) => {
      const bans = await resolve.guild(guild_id).bans.fetch({ limit });
      return bans.map(serializeBan);
    },
  }),

  defineTool({
    name: "get_ban",
    title: "Get ban",
    description: "Check whether a user is banned and why.",
    access: "read",
    input: { guild_id: guildIdField, user_id: snowflake },
    handler: async ({ guild_id, user_id }) => {
      const ban = await resolve
        .guild(guild_id)
        .bans.fetch({ user: user_id, force: true })
        .catch(() => null);
      return ban ? serializeBan(ban) : { user_id, banned: false };
    },
  }),

  defineTool({
    name: "ban_members_bulk",
    title: "Ban several users",
    description: "Ban up to 200 users at once (e.g. a raid). Reports which bans succeeded and which failed.",
    access: "destructive",
    input: {
      guild_id: guildIdField,
      user_ids: z.array(snowflake).min(1).max(200),
      delete_message_seconds: z
        .number()
        .int()
        .min(0)
        .max(7 * 24 * 3600)
        .optional(),
      reason: reasonField,
    },
    handler: async ({ guild_id, user_ids, delete_message_seconds, reason }) => {
      const result = await resolve
        .guild(guild_id)
        .bans.bulkCreate(user_ids, { deleteMessageSeconds: delete_message_seconds, reason });
      return { banned: result.bannedUsers, failed: result.failedUsers };
    },
  }),

  defineTool({
    name: "set_member_roles",
    title: "Set member roles",
    description: "Replace ALL roles of a member with the given list.",
    access: "write",
    input: { guild_id: guildIdField, user_id: snowflake, role_ids: z.array(snowflake).max(250), reason: reasonField },
    handler: async ({ guild_id, user_id, role_ids, reason }) => {
      const member = await resolve.member(user_id, guild_id);
      return serializeMember(await member.roles.set(role_ids, reason));
    },
  }),

  defineTool({
    name: "get_member_permissions",
    title: "Get member permissions",
    description: "List the permissions a member has in the guild, or in a specific channel when channel_id is given.",
    access: "read",
    input: { guild_id: guildIdField, user_id: snowflake, channel_id: snowflake.optional() },
    handler: async ({ guild_id, user_id, channel_id }) => {
      const member = await resolve.member(user_id, guild_id);
      const permissions = channel_id ? member.permissionsIn(await resolve.channel(channel_id)) : member.permissions;
      return permissions.toArray();
    },
  }),

  defineTool({
    name: "list_role_members",
    title: "List role members",
    description: "List all members holding a role. Requires the Server Members privileged intent.",
    access: "read",
    input: { guild_id: guildIdField, role_id: snowflake },
    handler: async ({ guild_id, role_id }) => {
      const guild = resolve.guild(guild_id);
      await guild.members.fetch();
      const role = await resolve.role(role_id, guild_id);
      return role.members.map(serializeMember);
    },
  }),
];
