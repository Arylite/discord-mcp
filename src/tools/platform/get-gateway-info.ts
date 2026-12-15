import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { defineTool } from "../../tooling.js";

export const getGatewayInfoTool = ({ client }: ToolContext) =>
  defineTool({
    name: "get_gateway_info",
    title: "Get gateway info",
    description: "Read the recommended shard count and session start limits of the bot.",
    access: "read",
    input: {},
    handler: async () => client.rest.get(Routes.gatewayBot()),
  });
