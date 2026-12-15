import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { prepare } from "./shared.js";

export const getApplicationCommandTool = (ctx: ToolContext) => {
  const { client } = ctx;
  const { applicationId } = prepare(ctx);
  return defineTool({
    name: "get_application_command",
    title: "Get slash command",
    description: "Get one registered command by id (global, or in a guild when guild_id is given).",
    access: "read",
    input: { command_id: snowflake, guild_id: snowflake.optional().describe("Omit for a global command.") },
    handler: async ({ command_id, guild_id }) =>
      client.rest.get(
        guild_id
          ? Routes.applicationGuildCommand(applicationId, guild_id, command_id)
          : Routes.applicationCommand(applicationId, command_id),
      ),
  });
};
