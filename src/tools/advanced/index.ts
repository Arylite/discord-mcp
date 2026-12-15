import type { ToolFactory } from "../../context.js";
import { addGuildMemberTool } from "./add-guild-member.js";
import { addInviteTargetUsersBulkTool } from "./add-invite-target-users-bulk.js";
import { createGuildFromTemplateTool } from "./create-guild-from-template.js";
import { editApplicationEmojiTool } from "./edit-application-emoji.js";
import { editBotGuildProfileTool } from "./edit-bot-guild-profile.js";
import { editMemberTool } from "./edit-member.js";
import { editMemberVerificationFormTool } from "./edit-member-verification-form.js";
import { editStageInstanceTool } from "./edit-stage-instance.js";
import { editStickerTool } from "./edit-sticker.js";
import { editTemplateTool } from "./edit-template.js";
import { executeWebhookGithubTool } from "./execute-webhook-github.js";
import { executeWebhookSlackTool } from "./execute-webhook-slack.js";
import { getInviteTargetUsersJobStatusTool } from "./get-invite-target-users-job-status.js";
import { leaveThreadTool } from "./leave-thread.js";
import { removeInviteTargetUsersBulkTool } from "./remove-invite-target-users-bulk.js";
import { setInviteTargetUsersTool } from "./set-invite-target-users.js";

/** Less common edits and operations that complete the REST API coverage. */
export const advancedTools: ToolFactory = (context) => [
  editMemberTool(context),
  addGuildMemberTool(context),
  editBotGuildProfileTool(context),
  editStickerTool(context),
  editTemplateTool(context),
  createGuildFromTemplateTool(context),
  editStageInstanceTool(context),
  editApplicationEmojiTool(context),
  editMemberVerificationFormTool(context),
  leaveThreadTool(context),
  executeWebhookSlackTool(context),
  executeWebhookGithubTool(context),
  setInviteTargetUsersTool(context),
  addInviteTargetUsersBulkTool(context),
  removeInviteTargetUsersBulkTool(context),
  getInviteTargetUsersJobStatusTool(context),
];
