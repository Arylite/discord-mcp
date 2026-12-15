import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { guildIdField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { prepare } from "./shared.js";

export const getCommandPermissionsTool = (ctx: ToolContext) => {
  const { client, resolve } = ctx;
  const { applicationId } = prepare(ctx);
  return defineTool({
    name: "get_command_permissions",
    title: "Get command permissions",
    description: "Read the permission overwrites of the bot's commands in a guild (all commands, or one).",
    access: "read",
    input: { guild_id: guildIdField, command_id: snowflake.optional() },
    handler: async ({ guild_id, command_id }) => {
      const guild = resolve.guild(guild_id);
      const route = command_id
        ? Routes.applicationCommandPermissions(applicationId, guild.id, command_id)
        : Routes.guildApplicationCommandsPermissions(applicationId, guild.id);
      return client.rest.get(route);
    },
  });
};
