import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { guildIdField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const getAutomodRuleTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "get_automod_rule",
    title: "Get AutoMod rule",
    description: "Get one AutoMod rule by id.",
    access: "read",
    untrusted: true,
    input: { guild_id: guildIdField, rule_id: snowflake },
    handler: async ({ guild_id, rule_id }) =>
      client.rest.get(Routes.guildAutoModerationRule(resolve.guild(guild_id).id, rule_id)),
  });
