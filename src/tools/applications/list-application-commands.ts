import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { prepare } from "./shared.js";

export const listApplicationCommandsTool = (ctx: ToolContext) => {
  const { client } = ctx;
  const { commandsRoute } = prepare(ctx);
  return defineTool({
    name: "list_application_commands",
    title: "List slash commands",
    description: "List the bot's global slash/context-menu commands, or those of one guild when guild_id is given.",
    access: "read",
    input: { guild_id: guildIdField.describe("Guild commands; omit for global commands.") },
    handler: async ({ guild_id }) => client.rest.get(commandsRoute(guild_id)),
  });
};
