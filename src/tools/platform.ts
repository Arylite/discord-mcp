import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolFactory } from "../context.js";
import { urlToDataUri } from "../media.js";
import { freeObject, guildIdField, reasonField, snowflake } from "../schemas.js";
import { defineTool } from "../tooling.js";

/** Endpoints discord.js has no high-level manager for, called through its REST client. */
export const platformTools: ToolFactory = ({ client, resolve }) => [
  defineTool({
    name: "get_guild_onboarding",
    title: "Get onboarding",
    description: "Read the onboarding configuration (prompts, default channels) of a community guild.",
    access: "read",
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => client.rest.get(Routes.guildOnboarding(resolve.guild(guild_id).id)),
  }),

  defineTool({
    name: "edit_guild_onboarding",
    title: "Edit onboarding",
    description:
      "Edit the onboarding of a community guild. prompts, when given, replaces all prompts (Discord onboarding prompt objects).",
    access: "write",
    input: {
      guild_id: guildIdField,
      enabled: z.boolean().optional(),
      default_channel_ids: z.array(snowflake).optional(),
      mode: z
        .union([z.literal(0), z.literal(1)])
        .optional()
        .describe("0 = default, 1 = advanced."),
      prompts: z.array(freeObject).optional(),
      reason: reasonField,
    },
    handler: async ({ guild_id, reason, ...body }) =>
      client.rest.put(Routes.guildOnboarding(resolve.guild(guild_id).id), { body, reason }),
  }),

  defineTool({
    name: "set_incident_actions",
    title: "Set raid protection",
    description:
      "Temporarily disable invites and/or DMs from guild members (raid protection). Pass an ISO date up to 24h ahead, or null to re-enable.",
    access: "write",
    input: {
      guild_id: guildIdField,
      invites_disabled_until: z.iso.datetime({ offset: true }).nullable().optional(),
      dms_disabled_until: z.iso.datetime({ offset: true }).nullable().optional(),
    },
    handler: async ({ guild_id, ...body }) =>
      client.rest.put(Routes.guildIncidentActions(resolve.guild(guild_id).id), { body }),
  }),

  defineTool({
    name: "list_soundboard_sounds",
    title: "List soundboard sounds",
    description: "List the custom soundboard sounds of a guild.",
    access: "read",
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => client.rest.get(Routes.guildSoundboardSounds(resolve.guild(guild_id).id)),
  }),

  defineTool({
    name: "list_default_soundboard_sounds",
    title: "List default soundboard sounds",
    description: "List Discord's built-in soundboard sounds.",
    access: "read",
    input: {},
    handler: async () => client.rest.get(Routes.soundboardDefaultSounds()),
  }),

  defineTool({
    name: "create_soundboard_sound",
    title: "Create soundboard sound",
    description: "Upload a soundboard sound from an MP3 or OGG URL (max 5.2 seconds, 512 KB).",
    access: "write",
    input: {
      guild_id: guildIdField,
      name: z.string().min(2).max(32),
      sound_url: z.url(),
      volume: z.number().min(0).max(1).optional(),
      emoji_name: z.string().optional().describe("Unicode emoji shown next to the sound."),
      reason: reasonField,
    },
    handler: async ({ guild_id, sound_url, reason, ...rest }) =>
      client.rest.post(Routes.guildSoundboardSounds(resolve.guild(guild_id).id), {
        body: { ...rest, sound: await urlToDataUri(sound_url) },
        reason,
      }),
  }),

  defineTool({
    name: "edit_soundboard_sound",
    title: "Edit soundboard sound",
    description: "Rename a soundboard sound or change its volume or emoji.",
    access: "write",
    input: {
      guild_id: guildIdField,
      sound_id: snowflake,
      name: z.string().min(2).max(32).optional(),
      volume: z.number().min(0).max(1).optional(),
      emoji_name: z.string().nullable().optional(),
      reason: reasonField,
    },
    handler: async ({ guild_id, sound_id, reason, ...body }) =>
      client.rest.patch(Routes.guildSoundboardSound(resolve.guild(guild_id).id, sound_id), { body, reason }),
  }),

  defineTool({
    name: "delete_soundboard_sound",
    title: "Delete soundboard sound",
    description: "Delete a custom soundboard sound.",
    access: "destructive",
    input: { guild_id: guildIdField, sound_id: snowflake, reason: reasonField },
    handler: async ({ guild_id, sound_id, reason }) => {
      await client.rest.delete(Routes.guildSoundboardSound(resolve.guild(guild_id).id, sound_id), { reason });
      return `Deleted sound ${sound_id}.`;
    },
  }),

  defineTool({
    name: "play_soundboard_sound",
    title: "Play soundboard sound",
    description: "Play a soundboard sound in a voice channel where the bot is connected.",
    access: "write",
    input: {
      channel_id: snowflake,
      sound_id: snowflake,
      source_guild_id: snowflake.optional().describe("Guild owning the sound, if not the channel's guild."),
    },
    handler: async ({ channel_id, sound_id, source_guild_id }) => {
      await client.rest.post(Routes.sendSoundboardSound(channel_id), {
        body: { sound_id, source_guild_id },
      });
      return `Played sound ${sound_id}.`;
    },
  }),

  defineTool({
    name: "set_voice_channel_status",
    title: "Set voice channel status",
    description: "Set the short status text shown under a voice channel's name (empty string clears it).",
    access: "write",
    input: { channel_id: snowflake, status: z.string().max(500) },
    handler: async ({ channel_id, status }) => {
      await client.rest.put(Routes.channelVoiceStatus(channel_id), { body: { status } });
      return "Voice channel status updated.";
    },
  }),

  defineTool({
    name: "list_voice_regions",
    title: "List voice regions",
    description: "List voice regions, for a guild when guild_id is given or globally otherwise.",
    access: "read",
    input: { guild_id: snowflake.optional() },
    handler: async ({ guild_id }) =>
      client.rest.get(guild_id ? Routes.guildVoiceRegions(guild_id) : Routes.voiceRegions()),
  }),

  defineTool({
    name: "list_sticker_packs",
    title: "List sticker packs",
    description: "List Discord's standard (Nitro) sticker packs.",
    access: "read",
    input: {},
    handler: async () => client.rest.get(Routes.stickerPacks()),
  }),

  defineTool({
    name: "get_sticker",
    title: "Get sticker",
    description: "Get any sticker by id.",
    access: "read",
    input: { sticker_id: snowflake },
    handler: async ({ sticker_id }) => client.rest.get(Routes.sticker(sticker_id)),
  }),

  defineTool({
    name: "get_guild_preview",
    title: "Get guild preview",
    description: "Get the public preview of a discoverable guild (name, counts, emojis, features).",
    access: "read",
    input: { guild_id: snowflake },
    handler: async ({ guild_id }) => client.rest.get(Routes.guildPreview(guild_id)),
  }),

  defineTool({
    name: "get_guild_widget_settings",
    title: "Get widget settings",
    description: "Read whether the guild widget is enabled and for which invite channel.",
    access: "read",
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => client.rest.get(Routes.guildWidgetSettings(resolve.guild(guild_id).id)),
  }),

  defineTool({
    name: "edit_guild_widget_settings",
    title: "Edit widget settings",
    description: "Enable/disable the guild widget and choose its invite channel.",
    access: "write",
    input: {
      guild_id: guildIdField,
      enabled: z.boolean().optional(),
      channel_id: snowflake.nullable().optional(),
      reason: reasonField,
    },
    handler: async ({ guild_id, reason, ...body }) =>
      client.rest.patch(Routes.guildWidgetSettings(resolve.guild(guild_id).id), { body, reason }),
  }),

  defineTool({
    name: "get_guild_widget",
    title: "Get guild widget",
    description: "Read the public widget data of a guild (online members, voice channels, invite).",
    access: "read",
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => client.rest.get(Routes.guildWidgetJSON(resolve.guild(guild_id).id)),
  }),

  defineTool({
    name: "set_guild_mfa_level",
    title: "Set guild MFA requirement",
    description: "Require (or stop requiring) 2FA for moderators. Only works when the bot's owner is the guild owner.",
    access: "write",
    input: { guild_id: guildIdField, require_mfa: z.boolean(), reason: reasonField },
    handler: async ({ guild_id, require_mfa, reason }) =>
      client.rest.post(Routes.guildMFA(resolve.guild(guild_id).id), { body: { level: require_mfa ? 1 : 0 }, reason }),
  }),

  defineTool({
    name: "get_role_member_counts",
    title: "Get role member counts",
    description: "Count the members of every role in a guild, without fetching the member list.",
    access: "read",
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => client.rest.get(Routes.guildRoleMemberCounts(resolve.guild(guild_id).id)),
  }),

  defineTool({
    name: "get_member_verification_form",
    title: "Get membership screening",
    description: "Read the membership screening (rules gate) form of a community guild.",
    access: "read",
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => client.rest.get(Routes.guildMemberVerification(resolve.guild(guild_id).id)),
  }),

  defineTool({
    name: "set_bot_nickname",
    title: "Set bot nickname",
    description: "Change the bot's own nickname in a guild (null resets it).",
    access: "write",
    input: { guild_id: guildIdField, nickname: z.string().max(32).nullable(), reason: reasonField },
    handler: async ({ guild_id, nickname, reason }) =>
      client.rest.patch(Routes.guildCurrentMemberNickname(resolve.guild(guild_id).id), {
        body: { nick: nickname },
        reason,
      }),
  }),

  defineTool({
    name: "edit_bot_profile",
    title: "Edit bot profile",
    description:
      "Change the bot account's username, avatar or banner (images by URL). Username changes are rate limited.",
    access: "write",
    input: {
      username: z.string().min(2).max(32).optional(),
      avatar_url: z.url().optional(),
      banner_url: z.url().optional(),
    },
    handler: async ({ username, avatar_url, banner_url }) =>
      client.rest.patch(Routes.user("@me"), {
        body: {
          username,
          avatar: avatar_url ? await urlToDataUri(avatar_url) : undefined,
          banner: banner_url ? await urlToDataUri(banner_url) : undefined,
        },
      }),
  }),

  defineTool({
    name: "create_dm_channel",
    title: "Open DM channel",
    description: "Open (or get) the DM channel with a user and return its id.",
    access: "write",
    input: { user_id: snowflake },
    handler: async ({ user_id }) => client.rest.post(Routes.userChannels(), { body: { recipient_id: user_id } }),
  }),

  defineTool({
    name: "follow_announcement_channel",
    title: "Follow announcement channel",
    description: "Make an announcement channel's posts appear in another channel of your guild.",
    access: "write",
    input: { announcement_channel_id: snowflake, target_channel_id: snowflake },
    handler: async ({ announcement_channel_id, target_channel_id }) =>
      client.rest.post(Routes.channelFollowers(announcement_channel_id), {
        body: { webhook_channel_id: target_channel_id },
      }),
  }),

  defineTool({
    name: "list_channel_invites",
    title: "List channel invites",
    description: "List the active invites of one channel.",
    access: "read",
    input: { channel_id: snowflake },
    handler: async ({ channel_id }) => client.rest.get(Routes.channelInvites(channel_id)),
  }),

  defineTool({
    name: "get_invite",
    title: "Get invite",
    description: "Resolve an invite code to its guild, channel and (optionally) member counts.",
    access: "read",
    input: { code: z.string().min(1) },
    handler: async ({ code }) =>
      client.rest.get(Routes.invite(code), {
        query: new URLSearchParams({ with_counts: "true", with_expiration: "true" }),
      }),
  }),

  defineTool({
    name: "get_template",
    title: "Get guild template",
    description: "Resolve a guild template code.",
    access: "read",
    input: { code: z.string().min(1) },
    handler: async ({ code }) => client.rest.get(Routes.template(code)),
  }),

  defineTool({
    name: "get_gateway_info",
    title: "Get gateway info",
    description: "Read the recommended shard count and session start limits of the bot.",
    access: "read",
    input: {},
    handler: async () => client.rest.get(Routes.gatewayBot()),
  }),
];
