import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const getGuildWidgetSettingsTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "get_guild_widget_settings",
    title: "Get widget settings",
    description: "Read whether the guild widget is enabled and for which invite channel.",
    access: "read",
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => client.rest.get(Routes.guildWidgetSettings(resolve.guild(guild_id).id)),
  });
