import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { commandBody, commandFields, prepare } from "./shared.js";

export const overwriteApplicationCommandsTool = (ctx: ToolContext) => {
  const { client } = ctx;
  const { commandsRoute } = prepare(ctx);
  return defineTool({
    name: "overwrite_application_commands",
    title: "Replace all slash commands",
    description:
      "Bulk-overwrite ALL commands of a scope (global, or one guild) with the given list. Commands not listed are deleted.",
    access: "destructive",
    input: {
      guild_id: guildIdField.describe("Overwrite this guild's commands; omit for global."),
      commands: z.array(z.object(commandFields)).max(100),
    },
    handler: async ({ guild_id, commands }) =>
      client.rest.put(commandsRoute(guild_id), { body: commands.map(commandBody) }),
  });
};
