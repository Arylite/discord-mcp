import type { ToolFactory } from "../../context.js";
import { createEmojisBulkTool } from "./create-emojis-bulk.js";
import { createScheduledEventsBulkTool } from "./create-scheduled-events-bulk.js";
import { enableCommunityModeTool } from "./enable-community-mode.js";
import { exportServerTool } from "./export-server.js";
import { getServerHealthTool } from "./get-server-health.js";
import { importServerTool } from "./import-server.js";
import { setServerGuideTool } from "./set-server-guide.js";

export const builderTools: ToolFactory = (context) => [
  enableCommunityModeTool(context),
  setServerGuideTool(context),
  exportServerTool(context),
  importServerTool(context),
  createScheduledEventsBulkTool(context),
  createEmojisBulkTool(context),
  getServerHealthTool(context),
];
