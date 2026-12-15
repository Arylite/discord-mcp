import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const editGuildWidgetSettingsTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "edit_guild_widget_settings",
    title: "Edit widget settings",
    description: "Enable/disable the guild widget and choose its invite channel.",
    access: "write",
    input: {
      guild_id: guildIdField,
      enabled: z.boolean().optional(),
      channel_id: snowflake.nullable().optional(),
      reason: reasonField,
    },
    handler: async ({ guild_id, reason, ...body }) =>
      client.rest.patch(Routes.guildWidgetSettings(resolve.guild(guild_id).id), { body, reason }),
  });
