import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { defineTool } from "../../tooling.js";

export const getGatewayUrlTool = ({ client }: ToolContext) =>
  defineTool({
    name: "get_gateway_url",
    title: "Get gateway URL",
    description: "Read the WebSocket gateway URL (no authentication needed).",
    access: "read",
    input: {},
    handler: async () => client.rest.get(Routes.gateway()),
  });
