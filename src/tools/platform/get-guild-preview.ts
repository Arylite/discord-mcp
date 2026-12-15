import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const getGuildPreviewTool = ({ client }: ToolContext) =>
  defineTool({
    name: "get_guild_preview",
    title: "Get guild preview",
    description: "Get the public preview of a discoverable guild (name, counts, emojis, features).",
    access: "read",
    input: { guild_id: snowflake },
    handler: async ({ guild_id }) => client.rest.get(Routes.guildPreview(guild_id)),
  });
