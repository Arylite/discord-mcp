import type { ToolFactory } from "../../context.js";
import { clearCacheTool } from "./clear-cache.js";
import { getCacheStatsTool } from "./get-cache-stats.js";
import { getServerStatsTool } from "./get-server-stats.js";
import { searchToolsTool } from "./search-tools.js";

/** Tools about the MCP server itself rather than Discord. */
export const systemTools: ToolFactory = (context) => [
  getCacheStatsTool(context),
  getServerStatsTool(context),
  clearCacheTool(context),
];

/** The only tool listed at first: it finds and loads the others. */
export const catalogTools: ToolFactory = (context) => [searchToolsTool(context)];
