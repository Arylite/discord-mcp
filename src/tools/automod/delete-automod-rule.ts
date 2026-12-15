import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const deleteAutomodRuleTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "delete_automod_rule",
    title: "Delete AutoMod rule",
    description: "Permanently delete an AutoMod rule.",
    access: "destructive",
    input: { guild_id: guildIdField, rule_id: snowflake, reason: reasonField },
    handler: async ({ guild_id, rule_id, reason }) => {
      await resolve.guild(guild_id).autoModerationRules.delete(rule_id, reason);
      return `Deleted AutoMod rule ${rule_id}.`;
    },
  });
