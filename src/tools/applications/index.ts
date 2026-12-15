import type { ToolFactory } from "../../context.js";
import { consumeEntitlementTool } from "./consume-entitlement.js";
import { createApplicationCommandTool } from "./create-application-command.js";
import { createApplicationEmojiTool } from "./create-application-emoji.js";
import { createTestEntitlementTool } from "./create-test-entitlement.js";
import { deleteApplicationCommandTool } from "./delete-application-command.js";
import { deleteApplicationEmojiTool } from "./delete-application-emoji.js";
import { deleteTestEntitlementTool } from "./delete-test-entitlement.js";
import { editApplicationCommandTool } from "./edit-application-command.js";
import { editApplicationInfoTool } from "./edit-application-info.js";
import { getApplicationInfoTool } from "./get-application-info.js";
import { getCommandPermissionsTool } from "./get-command-permissions.js";
import { getRoleConnectionMetadataTool } from "./get-role-connection-metadata.js";
import { listApplicationCommandsTool } from "./list-application-commands.js";
import { listApplicationEmojisTool } from "./list-application-emojis.js";
import { listEntitlementsTool } from "./list-entitlements.js";
import { listSkusTool } from "./list-skus.js";
import { overwriteApplicationCommandsTool } from "./overwrite-application-commands.js";
import { setRoleConnectionMetadataTool } from "./set-role-connection-metadata.js";

export const applicationTools: ToolFactory = (context) => [
  getApplicationInfoTool(context),
  editApplicationInfoTool(context),
  listApplicationCommandsTool(context),
  createApplicationCommandTool(context),
  editApplicationCommandTool(context),
  deleteApplicationCommandTool(context),
  overwriteApplicationCommandsTool(context),
  getCommandPermissionsTool(context),
  getRoleConnectionMetadataTool(context),
  setRoleConnectionMetadataTool(context),
  listApplicationEmojisTool(context),
  createApplicationEmojiTool(context),
  deleteApplicationEmojiTool(context),
  listSkusTool(context),
  listEntitlementsTool(context),
  createTestEntitlementTool(context),
  deleteTestEntitlementTool(context),
  consumeEntitlementTool(context),
];
