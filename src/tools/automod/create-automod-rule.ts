import { type AutoModerationActionOptions, AutoModerationActionType, AutoModerationRuleEventType } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { defineTool, ToolError } from "../../tooling.js";
import { serializeRule, TRIGGERS } from "./shared.js";

export const createAutomodRuleTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "create_automod_rule",
    title: "Create AutoMod rule",
    description:
      "Create an AutoMod rule that blocks messages (and optionally alerts a channel or times the author out). Triggers: 'keyword' (keyword_filter and/or regex_patterns), 'spam' (suspected spam), 'mention_spam' (mention_total_limit).",
    access: "write",
    input: {
      guild_id: guildIdField,
      name: z.string().min(1).max(100),
      trigger: z.enum(["keyword", "spam", "mention_spam"]),
      keyword_filter: z.array(z.string().max(60)).max(1000).optional().describe("Supports * wildcards."),
      regex_patterns: z.array(z.string().max(260)).max(10).optional(),
      allow_list: z.array(z.string().max(60)).max(100).optional(),
      mention_total_limit: z.number().int().min(1).max(50).optional(),
      block_message: z.boolean().default(true),
      alert_channel_id: snowflake.optional().describe("Send an alert to this channel when the rule triggers."),
      timeout_seconds: z.number().int().min(1).max(2_419_200).optional(),
      exempt_role_ids: z.array(snowflake).max(20).optional(),
      exempt_channel_ids: z.array(snowflake).max(50).optional(),
      enabled: z.boolean().default(true),
      reason: reasonField,
    },
    handler: async ({
      guild_id,
      trigger,
      keyword_filter,
      regex_patterns,
      allow_list,
      mention_total_limit,
      ...rest
    }) => {
      const actions: AutoModerationActionOptions[] = [];
      if (rest.block_message) actions.push({ type: AutoModerationActionType.BlockMessage });
      if (rest.alert_channel_id) {
        actions.push({ type: AutoModerationActionType.SendAlertMessage, metadata: { channel: rest.alert_channel_id } });
      }
      if (rest.timeout_seconds) {
        actions.push({ type: AutoModerationActionType.Timeout, metadata: { durationSeconds: rest.timeout_seconds } });
      }
      if (actions.length === 0) throw new ToolError("The rule needs at least one action.");

      const rule = await resolve.guild(guild_id).autoModerationRules.create({
        name: rest.name,
        eventType: AutoModerationRuleEventType.MessageSend,
        triggerType: TRIGGERS[trigger],
        triggerMetadata: {
          keywordFilter: keyword_filter,
          regexPatterns: regex_patterns,
          allowList: allow_list,
          mentionTotalLimit: mention_total_limit,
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
