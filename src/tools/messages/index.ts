import type { ToolFactory } from "../../context.js";
import { addReactionTool } from "./add-reaction.js";
import { bulkDeleteMessagesTool } from "./bulk-delete-messages.js";
import { clearReactionsTool } from "./clear-reactions.js";
import { createPollTool } from "./create-poll.js";
import { crosspostMessageTool } from "./crosspost-message.js";
import { deleteMessageTool } from "./delete-message.js";
import { deleteSystemMessagesTool } from "./delete-system-messages.js";
import { editMessageTool } from "./edit-message.js";
import { endPollTool } from "./end-poll.js";
import { getMessageTool } from "./get-message.js";
import { getPollResultsTool } from "./get-poll-results.js";
import { listPinnedMessagesTool } from "./list-pinned-messages.js";
import { listReactionUsersTool } from "./list-reaction-users.js";
import { pinMessageTool } from "./pin-message.js";
import { purgeUserMessagesTool } from "./purge-user-messages.js";
import { readMessagesTool } from "./read-messages.js";
import { removeReactionTool } from "./remove-reaction.js";
import { searchMessagesTool } from "./search-messages.js";
import { sendMessageTool } from "./send-message.js";
import { sendTypingTool } from "./send-typing.js";
import { unpinMessageTool } from "./unpin-message.js";

export const messageTools: ToolFactory = (context) => [
  sendMessageTool(context),
  readMessagesTool(context),
  getMessageTool(context),
  editMessageTool(context),
  deleteMessageTool(context),
  bulkDeleteMessagesTool(context),
  pinMessageTool(context),
  unpinMessageTool(context),
  listPinnedMessagesTool(context),
  addReactionTool(context),
  removeReactionTool(context),
  clearReactionsTool(context),
  listReactionUsersTool(context),
  crosspostMessageTool(context),
  sendTypingTool(context),
  searchMessagesTool(context),
  deleteSystemMessagesTool(context),
  purgeUserMessagesTool(context),
  createPollTool(context),
  getPollResultsTool(context),
  endPollTool(context),
];
