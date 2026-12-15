import { AutoModerationRuleEventType } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { defineTool, ToolError } from "../../tooling.js";
import { actionFields, buildActions, PRESETS, serializeRule, TRIGGERS } from "./shared.js";

export const createAutomodRuleTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "create_automod_rule",
    title: "Create AutoMod rule",
    description:
      "Create an AutoMod rule. Triggers: 'keyword' (keyword_filter and/or regex_patterns), 'keyword_preset' (Discord's own lists: presets profanity, sexual_content, slurs), 'spam' (suspected spam), 'mention_spam' (mention_total_limit, optionally mention_raid_protection), 'member_profile' (keywords checked against usernames, nicknames and bios). Actions: block the message, show custom_message, alert a channel, time the author out. Discord allows a limited number of rules per trigger type.",
    access: "write",
    input: {
      guild_id: guildIdField,
      name: z.string().min(1).max(100),
      trigger: z.enum(["keyword", "keyword_preset", "spam", "mention_spam", "member_profile"]),
      keyword_filter: z.array(z.string().max(60)).max(1000).optional().describe("Supports * wildcards."),
      regex_patterns: z.array(z.string().max(260)).max(10).optional(),
      allow_list: z.array(z.string().max(60)).max(1000).optional().describe("Words that must not trigger the rule."),
      presets: z
        .array(z.enum(["profanity", "sexual_content", "slurs"]))
        .optional()
        .describe("For keyword_preset."),
      mention_total_limit: z.number().int().min(1).max(50).optional(),
      mention_raid_protection: z
        .boolean()
        .optional()
        .describe("For mention_spam: also catch mass mentions during raids."),
      ...actionFields,
      exempt_role_ids: z.array(snowflake).max(20).optional(),
      exempt_channel_ids: z.array(snowflake).max(50).optional(),
      enabled: z.boolean().default(true),
      reason: reasonField,
    },
    handler: async ({ guild_id, trigger, keyword_filter, regex_patterns, allow_list, presets, ...rest }) => {
      // Blocking is the default action, as before, when nothing else is asked for.
      const wantsAnyAction = rest.block_message || rest.alert_channel_id || rest.timeout_seconds;
      const actions = buildActions({ ...rest, block_message: rest.block_message ?? !wantsAnyAction }, trigger);
      if (actions.length === 0) throw new ToolError("The rule needs at least one action.");
      const rule = await resolve.guild(guild_id).autoModerationRules.create({
        name: rest.name,
        eventType:
          trigger === "member_profile"
            ? AutoModerationRuleEventType.MemberUpdate
            : AutoModerationRuleEventType.MessageSend,
        triggerType: TRIGGERS[trigger],
        triggerMetadata: {
          keywordFilter: keyword_filter,
          regexPatterns: regex_patterns,
          allowList: allow_list,
          presets: presets?.map((preset) => PRESETS[preset]),
          mentionTotalLimit: rest.mention_total_limit,
          mentionRaidProtectionEnabled: rest.mention_raid_protection,
        },
        actions,
        enabled: rest.enabled,
        exemptRoles: rest.exempt_role_ids,
        exemptChannels: rest.exempt_channel_ids,
        reason: rest.reason,
      });
      return serializeRule(rule);
    },
  });
