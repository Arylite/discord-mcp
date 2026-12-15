import {
  AuditLogEvent,
  GuildDefaultMessageNotifications,
  GuildExplicitContentFilter,
  GuildVerificationLevel,
  Locale,
} from "discord.js";
import { z } from "zod";
import type { ToolFactory } from "../context.js";
import { guildIdField, reasonField, snowflake } from "../schemas.js";
import { serializeGuild } from "../serializers.js";
import { defineTool, ToolError } from "../tooling.js";

const LOCALES = Object.values(Locale) as [Locale, ...Locale[]];

const VERIFICATION_LEVELS = {
  none: GuildVerificationLevel.None,
  low: GuildVerificationLevel.Low,
  medium: GuildVerificationLevel.Medium,
  high: GuildVerificationLevel.High,
  very_high: GuildVerificationLevel.VeryHigh,
} as const;

const NOTIFICATION_LEVELS = {
  all_messages: GuildDefaultMessageNotifications.AllMessages,
  only_mentions: GuildDefaultMessageNotifications.OnlyMentions,
} as const;

const CONTENT_FILTERS = {
  disabled: GuildExplicitContentFilter.Disabled,
  members_without_roles: GuildExplicitContentFilter.MembersWithoutRoles,
  all_members: GuildExplicitContentFilter.AllMembers,
} as const;

export const guildTools: ToolFactory = ({ resolve }) => [
  defineTool({
    name: "list_guilds",
    title: "List guilds",
    description: "List the Discord guilds (servers) the bot is a member of.",
    access: "read",
    input: {},
    handler: async () => resolve.visibleGuilds().map(serializeGuild),
  }),

  defineTool({
    name: "get_guild_info",
    title: "Get guild info",
    description: "Get details about a guild: owner, member count, counts of channels and roles.",
    access: "read",
    untrusted: true,
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => {
      const guild = resolve.guild(guild_id);
      return {
        ...serializeGuild(guild),
        channel_count: guild.channels.cache.size,
        role_count: guild.roles.cache.size,
        premium_tier: guild.premiumTier,
        verification_level: guild.verificationLevel,
        preferred_locale: guild.preferredLocale,
        features: guild.features,
      };
    },
  }),

  defineTool({
    name: "edit_guild",
    title: "Edit guild",
    description:
      "Change guild settings: name, description, images (by URL, null removes), moderation levels, AFK, system/rules/updates channels and locale. Omitted fields are left unchanged.",
    access: "write",
    input: {
      guild_id: guildIdField,
      name: z.string().min(2).max(100).optional(),
      description: z.string().max(120).nullable().optional(),
      icon_url: z.url().nullable().optional(),
      banner_url: z.url().nullable().optional(),
      splash_url: z.url().nullable().optional(),
      verification_level: z.enum(["none", "low", "medium", "high", "very_high"]).optional(),
      default_notifications: z.enum(["all_messages", "only_mentions"]).optional(),
      explicit_content_filter: z.enum(["disabled", "members_without_roles", "all_members"]).optional(),
      afk_channel_id: snowflake.nullable().optional(),
      afk_timeout_seconds: z
        .union([z.literal(60), z.literal(300), z.literal(900), z.literal(1800), z.literal(3600)])
        .optional(),
      system_channel_id: snowflake.nullable().optional(),
      rules_channel_id: snowflake.nullable().optional(),
      public_updates_channel_id: snowflake.nullable().optional(),
      preferred_locale: z.enum(LOCALES).optional().describe("Discord locale code such as en-US or fr."),
      reason: reasonField,
    },
    handler: async (args) => {
      const guild = await resolve.guild(args.guild_id).edit({
        name: args.name,
        description: args.description,
        icon: args.icon_url,
        banner: args.banner_url,
        splash: args.splash_url,
        verificationLevel: args.verification_level && VERIFICATION_LEVELS[args.verification_level],
        defaultMessageNotifications: args.default_notifications && NOTIFICATION_LEVELS[args.default_notifications],
        explicitContentFilter: args.explicit_content_filter && CONTENT_FILTERS[args.explicit_content_filter],
        afkChannel: args.afk_channel_id,
        afkTimeout: args.afk_timeout_seconds,
        systemChannel: args.system_channel_id,
        rulesChannel: args.rules_channel_id,
        publicUpdatesChannel: args.public_updates_channel_id,
        preferredLocale: args.preferred_locale,
        reason: args.reason,
      });
      return serializeGuild(guild);
    },
  }),

  defineTool({
    name: "get_audit_log",
    title: "Get audit log",
    description:
      "Read recent audit log entries (who did what). Optionally filter by acting user. Requires the View Audit Log permission.",
    access: "read",
    untrusted: true,
    input: {
      guild_id: guildIdField,
      user_id: snowflake.optional().describe("Only entries performed by this user."),
      limit: z.number().int().min(1).max(100).default(25),
    },
    handler: async ({ guild_id, user_id, limit }) => {
      const logs = await resolve.guild(guild_id).fetchAuditLogs({ limit, user: user_id });
      return logs.entries.map((entry) => ({
        id: entry.id,
        action: AuditLogEvent[entry.action],
        executor_id: entry.executorId,
        target_id: entry.targetId,
        reason: entry.reason,
        created_at: entry.createdAt.toISOString(),
      }));
    },
  }),

  defineTool({
    name: "prune_members",
    title: "Prune inactive members",
    description:
      "Kick members who have been inactive for N days and have no roles. Runs as a dry run by default and only reports how many members would be removed.",
    access: "destructive",
    input: {
      guild_id: guildIdField,
      days: z.number().int().min(1).max(30),
      dry_run: z.boolean().default(true),
      reason: reasonField,
    },
    handler: async ({ guild_id, days, dry_run, reason }) => {
      const count = await resolve.guild(guild_id).members.prune({ days, dry: dry_run, reason });
      return dry_run ? `${count} members would be pruned (dry run).` : `Pruned ${count} members.`;
    },
  }),

  defineTool({
    name: "get_vanity_url",
    title: "Get vanity URL",
    description: "Get the guild's vanity invite code and its use count (requires the Manage Guild permission).",
    access: "read",
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => resolve.guild(guild_id).fetchVanityData(),
  }),

  defineTool({
    name: "list_integrations",
    title: "List integrations",
    description: "List the integrations (bots, Twitch, YouTube...) connected to a guild.",
    access: "read",
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) =>
      (await resolve.guild(guild_id).fetchIntegrations()).map((integration) => ({
        id: integration.id,
        name: integration.name,
        type: integration.type,
        enabled: integration.enabled,
      })),
  }),

  defineTool({
    name: "get_welcome_screen",
    title: "Get welcome screen",
    description: "Read the welcome screen of a community guild.",
    access: "read",
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => {
      const screen = await resolve.guild(guild_id).fetchWelcomeScreen();
      return {
        enabled: screen.enabled,
        description: screen.description,
        channels: screen.welcomeChannels.map((entry) => ({
          channel_id: entry.channelId,
          description: entry.description,
          emoji: entry.emoji?.name ?? null,
        })),
      };
    },
  }),

  defineTool({
    name: "edit_welcome_screen",
    title: "Edit welcome screen",
    description:
      "Enable/disable and edit the welcome screen of a community guild. welcome_channels replaces the whole list.",
    access: "write",
    input: {
      guild_id: guildIdField,
      enabled: z.boolean().optional(),
      description: z.string().max(140).optional(),
      welcome_channels: z
        .array(
          z.object({
            channel_id: snowflake,
            description: z.string().min(1).max(50),
            emoji: z.string().optional().describe("Unicode emoji."),
          }),
        )
        .max(5)
        .optional(),
    },
    handler: async ({ guild_id, enabled, description, welcome_channels }) => {
      const screen = await resolve.guild(guild_id).editWelcomeScreen({
        enabled,
        description,
        welcomeChannels: welcome_channels?.map((entry) => ({
          channel: entry.channel_id,
          description: entry.description,
          emoji: entry.emoji,
        })),
      });
      return { enabled: screen.enabled, description: screen.description };
    },
  }),

  defineTool({
    name: "list_templates",
    title: "List guild templates",
    description: "List the templates created from this guild.",
    access: "read",
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) =>
      (await resolve.guild(guild_id).fetchTemplates()).map((template) => ({
        code: template.code,
        name: template.name,
        description: template.description,
        usage_count: template.usageCount,
        url: template.url,
      })),
  }),

  defineTool({
    name: "create_template",
    title: "Create guild template",
    description: "Create a shareable template of the guild's structure (channels, roles, settings).",
    access: "write",
    input: {
      guild_id: guildIdField,
      name: z.string().min(1).max(100),
      description: z.string().max(120).optional(),
    },
    handler: async ({ guild_id, name, description }) => {
      const template = await resolve.guild(guild_id).createTemplate(name, description);
      return { code: template.code, name: template.name, url: template.url };
    },
  }),

  defineTool({
    name: "sync_template",
    title: "Sync guild template",
    description: "Update a template so it reflects the guild's current structure.",
    access: "write",
    input: { guild_id: guildIdField, code: z.string().min(1) },
    handler: async ({ guild_id, code }) => {
      const template = (await resolve.guild(guild_id).fetchTemplates()).get(code);
      if (!template) throw new ToolError(`Template ${code} not found.`);
      const synced = await template.sync();
      return { code: synced.code, name: synced.name, url: synced.url };
    },
  }),

  defineTool({
    name: "delete_template",
    title: "Delete guild template",
    description: "Delete a guild template.",
    access: "destructive",
    input: { guild_id: guildIdField, code: z.string().min(1) },
    handler: async ({ guild_id, code }) => {
      const template = (await resolve.guild(guild_id).fetchTemplates()).get(code);
      if (!template) throw new ToolError(`Template ${code} not found.`);
      await template.delete();
      return `Deleted template ${code}.`;
    },
  }),

  defineTool({
    name: "leave_guild",
    title: "Leave guild",
    description: "Make the bot leave a guild. It can only come back with a new invite.",
    access: "destructive",
    input: { guild_id: snowflake },
    handler: async ({ guild_id }) => {
      const guild = resolve.guild(guild_id);
      await guild.leave();
      return `Left guild ${guild.name}.`;
    },
  }),
];
