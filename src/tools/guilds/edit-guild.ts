import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { urlToDataUri } from "../../media.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { serializeGuild } from "../../serializers.js";
import { defineTool } from "../../tooling.js";
import { CONTENT_FILTERS, LOCALES, MUTABLE_FEATURES, NOTIFICATION_LEVELS, VERIFICATION_LEVELS } from "./shared.js";

export const editGuildTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "edit_guild",
    title: "Edit guild",
    description:
      "Change guild settings: name, description, images (by URL, null removes), moderation levels, AFK, system/rules/updates/safety-alert channels, locale, boost bar, and the switchable features (discoverable, invites disabled, raid alerts disabled). Omitted fields are left unchanged.",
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
      premium_progress_bar_enabled: z.boolean().optional().describe("Show the boost progress bar."),
      safety_alerts_channel_id: snowflake
        .nullable()
        .optional()
        .describe("Channel that receives raid and safety alerts."),
      enable_features: z.array(z.enum(MUTABLE_FEATURES)).optional().describe("Turn these guild features on."),
      disable_features: z.array(z.enum(MUTABLE_FEATURES)).optional().describe("Turn these guild features off."),
      reason: reasonField,
    },
    handler: async (args) => {
      const target = resolve.guild(args.guild_id);
      const features =
        args.enable_features || args.disable_features
          ? [...new Set([...target.features, ...(args.enable_features ?? [])])].filter(
              (feature) => !(args.disable_features as readonly string[] | undefined)?.includes(feature),
            )
          : undefined;
      const guild = await target.edit({
        features,
        premiumProgressBarEnabled: args.premium_progress_bar_enabled,
        safetyAlertsChannel: args.safety_alerts_channel_id,
        name: args.name,
        description: args.description,
        icon: await dataUriOrNull(args.icon_url),
        banner: await dataUriOrNull(args.banner_url),
        splash: await dataUriOrNull(args.splash_url),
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
  });

/** A public URL as a data URI; null (remove the image) and undefined (leave it) pass through. */
async function dataUriOrNull(url: string | null | undefined): Promise<string | null | undefined> {
  return url ? urlToDataUri(url) : url;
}
