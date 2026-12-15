import type { ToolFactory } from "../../context.js";
import { addRoleToMemberTool } from "./add-role-to-member.js";
import { createRoleTool } from "./create-role.js";
import { createRolesTool } from "./create-roles.js";
import { deleteRoleTool } from "./delete-role.js";
import { editRoleTool } from "./edit-role.js";
import { listRolesTool } from "./list-roles.js";
import { removeRoleFromMemberTool } from "./remove-role-from-member.js";
import { reorderRolesTool } from "./reorder-roles.js";

export const roleTools: ToolFactory = (context) => [
  listRolesTool(context),
  createRoleTool(context),
  editRoleTool(context),
  deleteRoleTool(context),
  addRoleToMemberTool(context),
  removeRoleFromMemberTool(context),
  createRolesTool(context),
  reorderRolesTool(context),
];
