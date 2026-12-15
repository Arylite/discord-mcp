import type { ToolFactory } from "../../context.js";
import { getBotInfoTool } from "./get-bot-info.js";
import { getUserTool } from "./get-user.js";
import { sendDirectMessageTool } from "./send-direct-message.js";
import { setBotPresenceTool } from "./set-bot-presence.js";

export const userTools: ToolFactory = (context) => [
  getBotInfoTool(context),
  getUserTool(context),
  sendDirectMessageTool(context),
  setBotPresenceTool(context),
];
