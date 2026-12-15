import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const listVoiceRegionsTool = ({ client }: ToolContext) =>
  defineTool({
    name: "list_voice_regions",
    title: "List voice regions",
    description: "List voice regions, for a guild when guild_id is given or globally otherwise.",
    access: "read",
    input: { guild_id: snowflake.optional() },
    handler: async ({ guild_id }) =>
      client.rest.get(guild_id ? Routes.guildVoiceRegions(guild_id) : Routes.voiceRegions()),
  });
