import type { ToolFactory } from "../../context.js";
import { createInviteTool } from "./create-invite.js";
import { deleteInviteTool } from "./delete-invite.js";
import { listInvitesTool } from "./list-invites.js";

export const inviteTools: ToolFactory = (context) => [
  listInvitesTool(context),
  createInviteTool(context),
  deleteInviteTool(context),
];
