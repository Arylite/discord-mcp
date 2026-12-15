import {
  type AutoModerationActionOptions,
  AutoModerationActionType,
  type AutoModerationRule,
  AutoModerationRuleKeywordPresetType,
  AutoModerationRuleTriggerType,
} from "discord.js";
import { z } from "zod";
import { snowflake } from "../../schemas.js";

export const TRIGGERS = {
  keyword: AutoModerationRuleTriggerType.Keyword,
  keyword_preset: AutoModerationRuleTriggerType.KeywordPreset,
  spam: AutoModerationRuleTriggerType.Spam,
  mention_spam: AutoModerationRuleTriggerType.MentionSpam,
  member_profile: AutoModerationRuleTriggerType.MemberProfile,
} as const;

export const PRESETS = {
  profanity: AutoModerationRuleKeywordPresetType.Profanity,
  sexual_content: AutoModerationRuleKeywordPresetType.SexualContent,
  slurs: AutoModerationRuleKeywordPresetType.Slurs,
} as const;

/** What a rule does when it triggers; shared by create_automod_rule and edit_automod_rule. */
export const actionFields = {
  block_message: z
    .boolean()
    .optional()
    .describe("Block the message (or, for member_profile, block the member's interactions)."),
  custom_message: z.string().max(150).optional().describe("Shown to the member when their message is blocked."),
  alert_channel_id: snowflake.optional().describe("Send an alert to this channel when the rule triggers."),
  timeout_seconds: z
    .number()
    .int()
    .min(1)
    .max(2_419_200)
    .optional()
    .describe("Time the author out (not for member_profile)."),
};

export interface ActionArgs {
  readonly block_message?: boolean | undefined;
  readonly custom_message?: string | undefined;
  readonly alert_channel_id?: string | undefined;
  readonly timeout_seconds?: number | undefined;
}

export function buildActions(args: ActionArgs, trigger: keyof typeof TRIGGERS): AutoModerationActionOptions[] {
  const actions: AutoModerationActionOptions[] = [];
  if (args.block_message) {
    actions.push(
      trigger === "member_profile"
        ? { type: AutoModerationActionType.BlockMessage }
        : {
            type: AutoModerationActionType.BlockMessage,
            ...(args.custom_message ? { metadata: { customMessage: args.custom_message } } : {}),
          },
    );
  }
  if (args.alert_channel_id) {
    actions.push({ type: AutoModerationActionType.SendAlertMessage, metadata: { channel: args.alert_channel_id } });
  }
  if (args.timeout_seconds) {
    actions.push({ type: AutoModerationActionType.Timeout, metadata: { durationSeconds: args.timeout_seconds } });
  }
  return actions;
}

export function serializeRule(rule: AutoModerationRule) {
  const metadata = rule.triggerMetadata;
  return {
    id: rule.id,
    name: rule.name,
    enabled: rule.enabled,
    trigger: AutoModerationRuleTriggerType[rule.triggerType],
    keyword_filter: metadata.keywordFilter,
    regex_patterns: metadata.regexPatterns,
    allow_list: metadata.allowList,
    presets: metadata.presets?.map((preset) => AutoModerationRuleKeywordPresetType[preset]),
    mention_total_limit: metadata.mentionTotalLimit,
    mention_raid_protection: metadata.mentionRaidProtectionEnabled,
    actions: rule.actions.map((action) => ({
      type: AutoModerationActionType[action.type],
      ...(action.metadata.channelId ? { channel_id: action.metadata.channelId } : {}),
      ...(action.metadata.durationSeconds ? { duration_seconds: action.metadata.durationSeconds } : {}),
      ...(action.metadata.customMessage ? { custom_message: action.metadata.customMessage } : {}),
    })),
    exempt_role_ids: [...rule.exemptRoles.keys()],
    exempt_channel_ids: [...rule.exemptChannels.keys()],
  };
}
