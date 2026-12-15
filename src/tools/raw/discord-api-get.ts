import type { ToolContext } from "../../context.js";
import { defineTool } from "../../tooling.js";
import { assertSafePath, path, query, toSearchParams } from "./shared.js";

export const discordApiGetTool = ({ client }: ToolContext) =>
  defineTool({
    name: "discord_api_get",
    title: "Raw Discord API GET",
    description: "Call any Discord REST endpoint with GET using the bot token. Read-only.",
    access: "read",
    input: { path, query },
    handler: async (args) =>
      client.rest.get(assertSafePath(args.path), {
        query: toSearchParams(args.query),
      }),
  });
