import type { ToolFactory } from "../../context.js";
import { clearCacheTool } from "./clear-cache.js";
import { enableToolsetsTool } from "./enable-toolsets.js";
import { getCacheStatsTool } from "./get-cache-stats.js";
import { getServerStatsTool } from "./get-server-stats.js";
import { listToolsetsTool } from "./list-toolsets.js";

/** Tools about the MCP server itself rather than Discord. */
export const systemTools: ToolFactory = (context) => [
  getCacheStatsTool(context),
  getServerStatsTool(context),
  clearCacheTool(context),
];

/** Only exposed when DISCORD_DYNAMIC_TOOLSETS is on. */
export const dynamicToolsetTools: ToolFactory = (context) => [listToolsetsTool(context), enableToolsetsTool(context)];
