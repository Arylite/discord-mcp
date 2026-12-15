import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { serializeRule } from "./shared.js";

export const editAutomodRuleTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "edit_automod_rule",
    title: "Edit AutoMod rule",
    description: "Rename, enable/disable or change the keywords of an AutoMod rule.",
    access: "write",
    input: {
      guild_id: guildIdField,
      rule_id: snowflake,
      name: z.string().min(1).max(100).optional(),
      enabled: z.boolean().optional(),
      keyword_filter: z.array(z.string().max(60)).max(1000).optional(),
      regex_patterns: z.array(z.string().max(260)).max(10).optional(),
      allow_list: z.array(z.string().max(60)).max(100).optional(),
      reason: reasonField,
    },
    handler: async ({ guild_id, rule_id, name, enabled, keyword_filter, regex_patterns, allow_list, reason }) => {
      const hasMetadata = keyword_filter || regex_patterns || allow_list;
      const rule = await resolve.guild(guild_id).autoModerationRules.edit(rule_id, {
        name,
        enabled,
        triggerMetadata: hasMetadata
          ? { keywordFilter: keyword_filter, regexPatterns: regex_patterns, allowList: allow_list }
          : undefined,
        reason,
      });
      return serializeRule(rule);
    },
  });
