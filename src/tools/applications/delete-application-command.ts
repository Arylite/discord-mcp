import type { ToolContext } from "../../context.js";
import { guildIdField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { prepare } from "./shared.js";

export const deleteApplicationCommandTool = (ctx: ToolContext) => {
  const { client } = ctx;
  const { commandRoute } = prepare(ctx);
  return defineTool({
    name: "delete_application_command",
    title: "Delete slash command",
    description: "Delete a registered command.",
    access: "destructive",
    input: {
      guild_id: guildIdField.describe("Guild of the command; omit for a global command."),
      command_id: snowflake,
    },
    handler: async ({ guild_id, command_id }) => {
      await client.rest.delete(commandRoute(command_id, guild_id));
      return `Deleted command ${command_id}.`;
    },
  });
};
