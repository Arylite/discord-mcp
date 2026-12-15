import type { ToolFactory } from "../../context.js";
import { clearCacheTool } from "./clear-cache.js";
import { getCacheStatsTool } from "./get-cache-stats.js";
import { getServerStatsTool } from "./get-server-stats.js";

/** Tools about the MCP server itself rather than Discord. */
export const systemTools: ToolFactory = (context) => [
  getCacheStatsTool(context),
  getServerStatsTool(context),
  clearCacheTool(context),
];
