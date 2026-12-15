import type { ToolContext } from "../../context.js";
import { defineTool } from "../../tooling.js";

export const getBotInfoTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "get_bot_info",
    title: "Get bot info",
    description: "Return the bot's identity, number of guilds, gateway latency and uptime.",
    access: "read",
    input: {},
    handler: async () => ({
      id: client.user.id,
      username: client.user.username,
      guild_count: resolve.visibleGuilds().length,
      ping_ms: client.ws.ping,
      uptime_seconds: Math.round((client.uptime ?? 0) / 1000),
    }),
  });
