import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolFactory } from "../context.js";
import { freeObject, guildIdField, reasonField, snowflake } from "../schemas.js";
import { defineTool } from "../tooling.js";

function queryOf(values: Record<string, string | number | undefined>): URLSearchParams {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined) query.set(key, String(value));
  }
  return query;
}

const lobbyId = snowflake.describe("Lobby id.");

/** Less common endpoints: computed permissions, polls, subscriptions, lobbies, voice states, invite targets. */
export const extendedTools: ToolFactory = ({ client, resolve }) => [
  defineTool({
    name: "get_guild_permissions_for_member",
    title: "Get computed guild permissions of a member",
    description: "Ask Discord for the permissions a member effectively has in the guild (roles resolved).",
    access: "read",
    input: { guild_id: guildIdField, user_id: snowflake },
    handler: async ({ guild_id, user_id }) =>
      client.rest.get(Routes.guildPermissionsMember(resolve.guild(guild_id).id, user_id)),
  }),

  defineTool({
    name: "get_guild_permissions_for_role",
    title: "Get computed guild permissions of a role",
    description: "Ask Discord for the permissions granted by a role in the guild.",
    access: "read",
    input: { guild_id: guildIdField, role_id: snowflake },
    handler: async ({ guild_id, role_id }) =>
      client.rest.get(Routes.guildPermissionsRole(resolve.guild(guild_id).id, role_id)),
  }),

  defineTool({
    name: "get_channel_permissions_for_member",
    title: "Get computed channel permissions of a member",
    description: "Ask Discord for the permissions a member effectively has in a channel (overwrites applied).",
    access: "read",
    input: { channel_id: snowflake, user_id: snowflake },
    handler: async ({ channel_id, user_id }) => client.rest.get(Routes.channelPermissionsMember(channel_id, user_id)),
  }),

  defineTool({
    name: "get_channel_permissions_for_role",
    title: "Get computed channel permissions of a role",
    description: "Ask Discord for the permissions a role effectively has in a channel (overwrites applied).",
    access: "read",
    input: { channel_id: snowflake, role_id: snowflake },
    handler: async ({ channel_id, role_id }) => client.rest.get(Routes.channelPermissionsRole(channel_id, role_id)),
  }),

  defineTool({
    name: "search_guild_messages",
    title: "Search guild messages",
    description: "Server-side message search across a guild (when available to the bot). Filters are optional.",
    access: "read",
    untrusted: true,
    input: {
      guild_id: guildIdField,
      content: z.string().min(1).optional(),
      author_id: snowflake.optional(),
      channel_id: snowflake.optional(),
      limit: z.number().int().min(1).max(25).default(25),
      offset: z.number().int().min(0).optional(),
    },
    handler: async ({ guild_id, ...filters }) =>
      client.rest.get(Routes.guildMessagesSearch(resolve.guild(guild_id).id), { query: queryOf(filters) }),
  }),

  defineTool({
    name: "list_poll_answer_voters",
    title: "List poll answer voters",
    description: "List the users who voted for one answer of a poll (answer ids come from get_poll_results).",
    access: "read",
    input: {
      channel_id: snowflake,
      message_id: snowflake,
      answer_id: z.number().int().min(1),
      limit: z.number().int().min(1).max(100).default(25),
    },
    handler: async ({ channel_id, message_id, answer_id, limit }) =>
      client.rest.get(Routes.pollAnswerVoters(channel_id, message_id, answer_id), { query: queryOf({ limit }) }),
  }),

  defineTool({
    name: "list_joined_private_archived_threads",
    title: "List joined private archived threads",
    description: "List archived private threads of a channel that the bot has joined.",
    access: "read",
    input: { channel_id: snowflake, limit: z.number().int().min(1).max(100).default(50) },
    handler: async ({ channel_id, limit }) =>
      client.rest.get(Routes.channelJoinedArchivedThreads(channel_id), { query: queryOf({ limit }) }),
  }),

  defineTool({
    name: "get_voice_state",
    title: "Get voice state",
    description: "Read the voice state of a user (or of the bot when user_id is omitted) in a guild.",
    access: "read",
    input: { guild_id: guildIdField, user_id: snowflake.optional() },
    handler: async ({ guild_id, user_id }) =>
      client.rest.get(Routes.guildVoiceState(resolve.guild(guild_id).id, user_id ?? "@me")),
  }),

  defineTool({
    name: "set_stage_voice_state",
    title: "Set stage speaker state",
    description:
      "In a stage channel: let a user speak (suppress false) or move them back to the audience (suppress true). The user must already be connected to the stage. Omit user_id to change the bot itself.",
    access: "write",
    input: {
      guild_id: guildIdField,
      channel_id: snowflake.describe("The stage channel."),
      user_id: snowflake.optional(),
      suppress: z.boolean(),
    },
    handler: async ({ guild_id, channel_id, user_id, suppress }) => {
      await client.rest.patch(Routes.guildVoiceState(resolve.guild(guild_id).id, user_id ?? "@me"), {
        body: { channel_id, suppress },
      });
      return suppress ? "Moved to the audience." : "Allowed to speak.";
    },
  }),

  defineTool({
    name: "delete_integration",
    title: "Delete integration",
    description: "Remove an integration (and its bot or connection) from a guild.",
    access: "destructive",
    input: { guild_id: guildIdField, integration_id: snowflake, reason: reasonField },
    handler: async ({ guild_id, integration_id, reason }) => {
      await client.rest.delete(Routes.guildIntegration(resolve.guild(guild_id).id, integration_id), { reason });
      return `Deleted integration ${integration_id}.`;
    },
  }),

  defineTool({
    name: "get_sticker_pack",
    title: "Get sticker pack",
    description: "Get one standard sticker pack by id.",
    access: "read",
    input: { pack_id: snowflake },
    handler: async ({ pack_id }) => client.rest.get(Routes.stickerPack(pack_id)),
  }),

  defineTool({
    name: "create_guild",
    title: "Create guild",
    description: "Create a new guild owned by the bot (only possible while the bot is in fewer than 10 guilds).",
    access: "write",
    input: { name: z.string().min(2).max(100) },
    handler: async ({ name }) => client.rest.post(Routes.guilds(), { body: { name } }),
  }),

  defineTool({
    name: "delete_guild",
    title: "Delete guild",
    description: "Permanently delete a guild. Only works when the bot is the guild's owner. This cannot be undone.",
    access: "destructive",
    input: { guild_id: snowflake },
    handler: async ({ guild_id }) => {
      await client.rest.delete(Routes.guild(guild_id));
      return `Deleted guild ${guild_id}.`;
    },
  }),

  defineTool({
    name: "get_gateway_url",
    title: "Get gateway URL",
    description: "Read the WebSocket gateway URL (no authentication needed).",
    access: "read",
    input: {},
    handler: async () => client.rest.get(Routes.gateway()),
  }),

  defineTool({
    name: "get_invite_target_users",
    title: "Get invite target users",
    description: "Read the list of users allowed to use a targeted invite.",
    access: "read",
    input: { code: z.string().min(1) },
    handler: async ({ code }) => client.rest.get(Routes.inviteTargetUsers(code)),
  }),

  defineTool({
    name: "add_invite_target_user",
    title: "Add invite target user",
    description: "Allow one more user to use a targeted invite.",
    access: "write",
    input: { code: z.string().min(1), user_id: snowflake },
    handler: async ({ code, user_id }) => {
      await client.rest.put(Routes.inviteTargetUser(code, user_id));
      return `Allowed ${user_id} to use invite ${code}.`;
    },
  }),

  defineTool({
    name: "remove_invite_target_user",
    title: "Remove invite target user",
    description: "Stop allowing a user to use a targeted invite.",
    access: "write",
    input: { code: z.string().min(1), user_id: snowflake },
    handler: async ({ code, user_id }) => {
      await client.rest.delete(Routes.inviteTargetUser(code, user_id));
      return `Removed ${user_id} from invite ${code}.`;
    },
  }),

  defineTool({
    name: "list_sku_subscriptions",
    title: "List SKU subscriptions",
    description: "List the subscriptions of a SKU of the application, optionally for one user.",
    access: "read",
    input: {
      sku_id: snowflake,
      user_id: snowflake.optional(),
      limit: z.number().int().min(1).max(100).default(50),
    },
    handler: async ({ sku_id, user_id, limit }) =>
      client.rest.get(Routes.skuSubscriptions(sku_id), { query: queryOf({ user_id, limit }) }),
  }),

  defineTool({
    name: "get_sku_subscription",
    title: "Get SKU subscription",
    description: "Read one subscription of a SKU.",
    access: "read",
    input: { sku_id: snowflake, subscription_id: snowflake },
    handler: async ({ sku_id, subscription_id }) => client.rest.get(Routes.skuSubscription(sku_id, subscription_id)),
  }),

  defineTool({
    name: "get_activity_instance",
    title: "Get activity instance",
    description: "Read a running instance of the application's embedded activity.",
    access: "read",
    input: { instance_id: z.string().min(1) },
    handler: async ({ instance_id }) =>
      client.rest.get(Routes.applicationActivityInstance(client.application.id, instance_id)),
  }),

  defineTool({
    name: "create_lobby",
    title: "Create lobby",
    description: "Create a lobby (Social SDK) with optional metadata, initial members and idle timeout.",
    access: "write",
    input: {
      metadata: freeObject.optional().describe("String key/value metadata."),
      members: z
        .array(z.object({ id: snowflake, metadata: freeObject.optional(), flags: z.number().int().optional() }))
        .max(25)
        .optional(),
      idle_timeout_seconds: z.number().int().min(5).max(604800).optional(),
    },
    handler: async (body) => client.rest.post(Routes.lobbies(), { body }),
  }),

  defineTool({
    name: "get_lobby",
    title: "Get lobby",
    description: "Read a lobby.",
    access: "read",
    input: { lobby_id: lobbyId },
    handler: async ({ lobby_id }) => client.rest.get(Routes.lobby(lobby_id)),
  }),

  defineTool({
    name: "edit_lobby",
    title: "Edit lobby",
    description: "Edit a lobby's metadata, members or idle timeout.",
    access: "write",
    input: {
      lobby_id: lobbyId,
      metadata: freeObject.nullable().optional(),
      members: z
        .array(z.object({ id: snowflake, metadata: freeObject.optional(), flags: z.number().int().optional() }))
        .max(25)
        .optional(),
      idle_timeout_seconds: z.number().int().min(5).max(604800).optional(),
    },
    handler: async ({ lobby_id, ...body }) => client.rest.patch(Routes.lobby(lobby_id), { body }),
  }),

  defineTool({
    name: "delete_lobby",
    title: "Delete lobby",
    description: "Delete a lobby.",
    access: "destructive",
    input: { lobby_id: lobbyId },
    handler: async ({ lobby_id }) => {
      await client.rest.delete(Routes.lobby(lobby_id));
      return `Deleted lobby ${lobby_id}.`;
    },
  }),

  defineTool({
    name: "set_lobby_member",
    title: "Add or update lobby member",
    description: "Add a user to a lobby or update their metadata and flags.",
    access: "write",
    input: {
      lobby_id: lobbyId,
      user_id: snowflake,
      metadata: freeObject.optional(),
      flags: z.number().int().optional(),
    },
    handler: async ({ lobby_id, user_id, ...body }) => client.rest.put(Routes.lobbyMember(lobby_id, user_id), { body }),
  }),

  defineTool({
    name: "remove_lobby_member",
    title: "Remove lobby member",
    description: "Remove a user from a lobby.",
    access: "destructive",
    input: { lobby_id: lobbyId, user_id: snowflake },
    handler: async ({ lobby_id, user_id }) => {
      await client.rest.delete(Routes.lobbyMember(lobby_id, user_id));
      return `Removed ${user_id} from lobby ${lobby_id}.`;
    },
  }),

  defineTool({
    name: "bulk_update_lobby_members",
    title: "Bulk update lobby members",
    description: "Add, update or remove up to 25 lobby members in one call (set remove_member true to remove).",
    access: "write",
    input: {
      lobby_id: lobbyId,
      members: z
        .array(
          z.object({
            id: snowflake,
            metadata: freeObject.optional(),
            flags: z.number().int().optional(),
            remove_member: z.boolean().optional(),
          }),
        )
        .min(1)
        .max(25),
    },
    handler: async ({ lobby_id, members }) => client.rest.post(Routes.lobbyMembersBulk(lobby_id), { body: members }),
  }),

  defineTool({
    name: "create_lobby_member_invite",
    title: "Create lobby invite",
    description: "Create an invite for a lobby member (defaults to the bot).",
    access: "write",
    input: { lobby_id: lobbyId, user_id: snowflake.optional() },
    handler: async ({ lobby_id, user_id }) => client.rest.post(Routes.lobbyMemberInvites(lobby_id, user_id ?? "@me")),
  }),

  defineTool({
    name: "link_lobby_channel",
    title: "Link lobby to channel",
    description: "Link a lobby to a guild text channel, or unlink it by omitting channel_id.",
    access: "write",
    input: { lobby_id: lobbyId, channel_id: snowflake.optional() },
    handler: async ({ lobby_id, channel_id }) =>
      client.rest.patch(Routes.lobbyChannelLinking(lobby_id), { body: { channel_id } }),
  }),

  defineTool({
    name: "list_lobby_messages",
    title: "List lobby messages",
    description: "Read the recent messages of a lobby.",
    access: "read",
    untrusted: true,
    input: { lobby_id: lobbyId, limit: z.number().int().min(1).max(200).default(50) },
    handler: async ({ lobby_id, limit }) =>
      client.rest.get(Routes.lobbyMessages(lobby_id), { query: queryOf({ limit }) }),
  }),

  defineTool({
    name: "send_lobby_message",
    title: "Send lobby message",
    description: "Send a message to a lobby.",
    access: "write",
    input: { lobby_id: lobbyId, content: z.string().min(1).max(2000), metadata: freeObject.optional() },
    handler: async ({ lobby_id, ...body }) => client.rest.post(Routes.lobbyMessages(lobby_id), { body }),
  }),

  defineTool({
    name: "set_lobby_message_moderation_metadata",
    title: "Set lobby message moderation metadata",
    description: "Attach moderation metadata (string key/values) to a lobby message.",
    access: "write",
    input: { lobby_id: lobbyId, message_id: snowflake, metadata: freeObject },
    handler: async ({ lobby_id, message_id, metadata }) =>
      client.rest.put(Routes.lobbyMessageModerationMetadata(lobby_id, message_id), { body: metadata }),
  }),
];
