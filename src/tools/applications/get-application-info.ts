import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { defineTool } from "../../tooling.js";

export const getApplicationInfoTool = ({ client }: ToolContext) =>
  defineTool({
    name: "get_application_info",
    title: "Get application info",
    description: "Read the bot application's settings: description, tags, install params, flags.",
    access: "read",
    input: {},
    handler: async () => client.rest.get(Routes.currentApplication()),
  });
