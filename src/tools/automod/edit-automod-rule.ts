import { AutoModerationRuleTriggerType } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { defineTool, ToolError } from "../../tooling.js";
import { actionFields, buildActions, PRESETS, serializeRule, TRIGGERS } from "./shared.js";

export const editAutomodRuleTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "edit_automod_rule",
    title: "Edit AutoMod rule",
    description:
      "Change an AutoMod rule. Only the fields you give are changed: keyword lists, presets, mention limit, exemptions and enabled state keep their current value otherwise. Giving any action field (block_message, custom_message, alert_channel_id, timeout_seconds) replaces the rule's whole list of actions with what you give.",
    access: "write",
    input: {
      guild_id: guildIdField,
      rule_id: snowflake,
      name: z.string().min(1).max(100).optional(),
      enabled: z.boolean().optional(),
      keyword_filter: z.array(z.string().max(60)).max(1000).optional(),
      regex_patterns: z.array(z.string().max(260)).max(10).optional(),
      allow_list: z.array(z.string().max(60)).max(1000).optional(),
      presets: z.array(z.enum(["profanity", "sexual_content", "slurs"])).optional(),
      mention_total_limit: z.number().int().min(1).max(50).optional(),
      mention_raid_protection: z.boolean().optional(),
      ...actionFields,
      exempt_role_ids: z.array(snowflake).max(20).optional(),
      exempt_channel_ids: z.array(snowflake).max(50).optional(),
      reason: reasonField,
    },
    handler: async ({ guild_id, rule_id, name, enabled, reason, ...changes }) => {
      const guild = resolve.guild(guild_id);
      const current = await guild.autoModerationRules.fetch(rule_id);
      const before = current.triggerMetadata;
      const triggerName = (Object.keys(TRIGGERS) as (keyof typeof TRIGGERS)[]).find(
        (key) => TRIGGERS[key] === current.triggerType,
      );
      if (!triggerName) throw new ToolError(`Rule ${rule_id} has a trigger type this tool cannot edit.`);
      const wantsActions =
        changes.block_message !== undefined ||
        changes.custom_message !== undefined ||
        changes.alert_channel_id !== undefined ||
        changes.timeout_seconds !== undefined;
      const actions = wantsActions ? buildActions(changes, triggerName) : undefined;
      if (actions && actions.length === 0) throw new ToolError("The rule needs at least one action.");
      // Discord replaces the whole trigger metadata, so what is not changed is sent again.
      const isKeywordTrigger =
        current.triggerType === AutoModerationRuleTriggerType.Keyword ||
        current.triggerType === AutoModerationRuleTriggerType.MemberProfile;
      const rule = await guild.autoModerationRules.edit(rule_id, {
        name,
        enabled,
        triggerMetadata: {
          keywordFilter: changes.keyword_filter ?? (isKeywordTrigger ? before.keywordFilter : undefined),
          regexPatterns: changes.regex_patterns ?? (isKeywordTrigger ? before.regexPatterns : undefined),
          allowList: changes.allow_list ?? before.allowList,
          presets:
            changes.presets?.map((preset) => PRESETS[preset]) ??
            (before.presets?.length ? [...before.presets] : undefined),
          mentionTotalLimit: changes.mention_total_limit ?? before.mentionTotalLimit ?? undefined,
          mentionRaidProtectionEnabled: changes.mention_raid_protection ?? before.mentionRaidProtectionEnabled,
        },
        ...(actions ? { actions } : {}),
        exemptRoles: changes.exempt_role_ids,
        exemptChannels: changes.exempt_channel_ids,
        reason,
      });
      return serializeRule(rule);
    },
  });
