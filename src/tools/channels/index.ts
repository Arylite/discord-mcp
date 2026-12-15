import type { ToolFactory } from "../../context.js";
import { cloneChannelTool } from "./clone-channel.js";
import { copyChannelPermissionsTool } from "./copy-channel-permissions.js";
import { createChannelTool } from "./create-channel.js";
import { createChannelStructureTool } from "./create-channel-structure.js";
import { deleteChannelTool } from "./delete-channel.js";
import { editChannelTool } from "./edit-channel.js";
import { getChannelTool } from "./get-channel.js";
import { getChannelAccessTool } from "./get-channel-access.js";
import { listChannelPermissionsTool } from "./list-channel-permissions.js";
import { listChannelsTool } from "./list-channels.js";
import { listForumTagsTool } from "./list-forum-tags.js";
import { lockChannelTool } from "./lock-channel.js";
import { removeChannelPermissionsTool } from "./remove-channel-permissions.js";
import { reorderChannelsTool } from "./reorder-channels.js";
import { setChannelPermissionsTool } from "./set-channel-permissions.js";
import { setForumTagsTool } from "./set-forum-tags.js";
import { unlockChannelTool } from "./unlock-channel.js";

export const channelTools: ToolFactory = (context) => [
  listChannelsTool(context),
  getChannelTool(context),
  createChannelTool(context),
  editChannelTool(context),
  deleteChannelTool(context),
  setChannelPermissionsTool(context),
  removeChannelPermissionsTool(context),
  listChannelPermissionsTool(context),
  createChannelStructureTool(context),
  cloneChannelTool(context),
  reorderChannelsTool(context),
  lockChannelTool(context),
  unlockChannelTool(context),
  copyChannelPermissionsTool(context),
  getChannelAccessTool(context),
  listForumTagsTool(context),
  setForumTagsTool(context),
];
