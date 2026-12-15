import type { ToolContext } from "../../context.js";
import { serializeGuild } from "../../serializers.js";
import { defineTool } from "../../tooling.js";

export const listGuildsTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "list_guilds",
    title: "List guilds",
    description: "List the Discord guilds (servers) the bot is a member of.",
    access: "read",
    input: {},
    handler: async () => resolve.visibleGuilds().map(serializeGuild),
  });
