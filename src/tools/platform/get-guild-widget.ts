import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const getGuildWidgetTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "get_guild_widget",
    title: "Get guild widget",
    description: "Read the public widget data of a guild (online members, voice channels, invite).",
    access: "read",
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => client.rest.get(Routes.guildWidgetJSON(resolve.guild(guild_id).id)),
  });
