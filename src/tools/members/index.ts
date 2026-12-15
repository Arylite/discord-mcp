import type { ToolFactory } from "../../context.js";
import { banMemberTool } from "./ban-member.js";
import { banMembersBulkTool } from "./ban-members-bulk.js";
import { getBanTool } from "./get-ban.js";
import { getMemberTool } from "./get-member.js";
import { getMemberPermissionsTool } from "./get-member-permissions.js";
import { kickMemberTool } from "./kick-member.js";
import { listBansTool } from "./list-bans.js";
import { listMembersTool } from "./list-members.js";
import { listRoleMembersTool } from "./list-role-members.js";
import { searchMembersTool } from "./search-members.js";
import { setMemberRolesTool } from "./set-member-roles.js";
import { setNicknameTool } from "./set-nickname.js";
import { timeoutMemberTool } from "./timeout-member.js";
import { unbanMemberTool } from "./unban-member.js";

export const memberTools: ToolFactory = (context) => [
  listMembersTool(context),
  searchMembersTool(context),
  getMemberTool(context),
  setNicknameTool(context),
  timeoutMemberTool(context),
  kickMemberTool(context),
  banMemberTool(context),
  unbanMemberTool(context),
  listBansTool(context),
  getBanTool(context),
  banMembersBulkTool(context),
  setMemberRolesTool(context),
  getMemberPermissionsTool(context),
  listRoleMembersTool(context),
];
