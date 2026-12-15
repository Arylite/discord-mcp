import type { ToolContext } from "../../context.js";
import { guildIdField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { type CommandInput, commandBody, commandFields, prepare } from "./shared.js";

export const editApplicationCommandTool = (ctx: ToolContext) => {
  const { client } = ctx;
  const { commandRoute } = prepare(ctx);
  return defineTool({
    name: "edit_application_command",
    title: "Edit slash command",
    description: "Edit a registered command.",
    access: "write",
    input: {
      guild_id: guildIdField.describe("Guild of the command; omit for a global command."),
      command_id: snowflake,
      ...Object.fromEntries(Object.entries(commandFields).map(([key, schema]) => [key, schema.optional()])),
    },
    handler: async ({ guild_id, command_id, ...command }) =>
      client.rest.patch(commandRoute(command_id, guild_id), { body: commandBody(command as CommandInput) }),
  });
};
