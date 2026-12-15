import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { commandBody, commandFields, prepare } from "./shared.js";

export const createApplicationCommandTool = (ctx: ToolContext) => {
  const { client } = ctx;
  const { commandsRoute } = prepare(ctx);
  return defineTool({
    name: "create_application_command",
    title: "Create slash command",
    description:
      "Register a slash command or context-menu command (globally, or in one guild for instant availability). The MCP server does not answer interactions: pair this with a bot that handles them.",
    access: "write",
    input: { guild_id: guildIdField.describe("Register in this guild only; omit for global."), ...commandFields },
    handler: async ({ guild_id, ...command }) =>
      client.rest.post(commandsRoute(guild_id), { body: commandBody(command) }),
  });
};
