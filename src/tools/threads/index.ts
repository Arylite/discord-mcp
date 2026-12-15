import type { ToolFactory } from "../../context.js";
import { addThreadMemberTool } from "./add-thread-member.js";
import { createThreadTool } from "./create-thread.js";
import { editThreadTool } from "./edit-thread.js";
import { joinThreadTool } from "./join-thread.js";
import { listActiveThreadsTool } from "./list-active-threads.js";
import { listArchivedThreadsTool } from "./list-archived-threads.js";
import { listThreadMembersTool } from "./list-thread-members.js";
import { removeThreadMemberTool } from "./remove-thread-member.js";

export const threadTools: ToolFactory = (context) => [
  createThreadTool(context),
  listActiveThreadsTool(context),
  editThreadTool(context),
  listArchivedThreadsTool(context),
  joinThreadTool(context),
  listThreadMembersTool(context),
  addThreadMemberTool(context),
  removeThreadMemberTool(context),
];
