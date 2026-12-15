import { AutoModerationActionType, type AutoModerationRule, AutoModerationRuleTriggerType } from "discord.js";

export const TRIGGERS = {
  keyword: AutoModerationRuleTriggerType.Keyword,
  spam: AutoModerationRuleTriggerType.Spam,
  mention_spam: AutoModerationRuleTriggerType.MentionSpam,
} as const;

export function serializeRule(rule: AutoModerationRule) {
  return {
    id: rule.id,
    name: rule.name,
    enabled: rule.enabled,
    trigger: AutoModerationRuleTriggerType[rule.triggerType],
    keyword_filter: rule.triggerMetadata.keywordFilter,
    regex_patterns: rule.triggerMetadata.regexPatterns,
    allow_list: rule.triggerMetadata.allowList,
    mention_total_limit: rule.triggerMetadata.mentionTotalLimit,
    actions: rule.actions.map((action) => AutoModerationActionType[action.type]),
    exempt_role_ids: [...rule.exemptRoles.keys()],
    exempt_channel_ids: [...rule.exemptChannels.keys()],
  };
}
