import type { ToolContext } from "../../context.js";
import { defineTool } from "../../tooling.js";

export const getServerStatsTool = ({ cache, metrics }: ToolContext) =>
  defineTool({
    name: "get_server_stats",
    title: "Get server statistics",
    description:
      "Show how this MCP server has been used since it started: uptime, calls, errors and average and maximum duration per tool, plus cache statistics.",
    access: "read",
    input: {},
    handler: async () => ({ ...metrics.snapshot(), cache: cache.stats() }),
  });
