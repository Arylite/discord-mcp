import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const getVanityUrlTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "get_vanity_url",
    title: "Get vanity URL",
    description: "Get the guild's vanity invite code and its use count (requires the Manage Guild permission).",
    access: "read",
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => resolve.guild(guild_id).fetchVanityData(),
  });
