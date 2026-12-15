import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { serializeRule } from "./shared.js";

export const listAutomodRulesTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "list_automod_rules",
    title: "List AutoMod rules",
    description: "List the AutoMod rules of a guild.",
    access: "read",
    untrusted: true,
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => (await resolve.guild(guild_id).autoModerationRules.fetch()).map(serializeRule),
  });
