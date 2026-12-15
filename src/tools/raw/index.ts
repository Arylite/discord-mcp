import type { ToolFactory } from "../../context.js";
import { discordApiGetTool } from "./discord-api-get.js";
import { discordApiRequestTool } from "./discord-api-request.js";

export const rawTools: ToolFactory = (context) => [discordApiGetTool(context), discordApiRequestTool(context)];
