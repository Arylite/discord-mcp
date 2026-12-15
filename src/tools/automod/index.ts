import type { ToolFactory } from "../../context.js";
import { createAutomodRuleTool } from "./create-automod-rule.js";
import { deleteAutomodRuleTool } from "./delete-automod-rule.js";
import { editAutomodRuleTool } from "./edit-automod-rule.js";
import { listAutomodRulesTool } from "./list-automod-rules.js";

export const autoModTools: ToolFactory = (context) => [
  listAutomodRulesTool(context),
  createAutomodRuleTool(context),
  editAutomodRuleTool(context),
  deleteAutomodRuleTool(context),
];
