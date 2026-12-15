import type { ToolFactory } from "../../context.js";
import { createTemplateTool } from "./create-template.js";
import { deleteTemplateTool } from "./delete-template.js";
import { editGuildTool } from "./edit-guild.js";
import { editWelcomeScreenTool } from "./edit-welcome-screen.js";
import { getAuditLogTool } from "./get-audit-log.js";
import { getGuildInfoTool } from "./get-guild-info.js";
import { getVanityUrlTool } from "./get-vanity-url.js";
import { getWelcomeScreenTool } from "./get-welcome-screen.js";
import { leaveGuildTool } from "./leave-guild.js";
import { listGuildsTool } from "./list-guilds.js";
import { listIntegrationsTool } from "./list-integrations.js";
import { listTemplatesTool } from "./list-templates.js";
import { pruneMembersTool } from "./prune-members.js";
import { syncTemplateTool } from "./sync-template.js";

export const guildTools: ToolFactory = (context) => [
  listGuildsTool(context),
  getGuildInfoTool(context),
  editGuildTool(context),
  getAuditLogTool(context),
  pruneMembersTool(context),
  getVanityUrlTool(context),
  listIntegrationsTool(context),
  getWelcomeScreenTool(context),
  editWelcomeScreenTool(context),
  listTemplatesTool(context),
  createTemplateTool(context),
  syncTemplateTool(context),
  deleteTemplateTool(context),
  leaveGuildTool(context),
];
