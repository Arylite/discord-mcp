import type { ToolFactory } from "../../context.js";
import { addInviteTargetUserTool } from "./add-invite-target-user.js";
import { bulkUpdateLobbyMembersTool } from "./bulk-update-lobby-members.js";
import { createGuildTool } from "./create-guild.js";
import { createLobbyTool } from "./create-lobby.js";
import { createLobbyMemberInviteTool } from "./create-lobby-member-invite.js";
import { deleteGuildTool } from "./delete-guild.js";
import { deleteIntegrationTool } from "./delete-integration.js";
import { deleteLobbyTool } from "./delete-lobby.js";
import { editLobbyTool } from "./edit-lobby.js";
import { getActivityInstanceTool } from "./get-activity-instance.js";
import { getChannelPermissionsForMemberTool } from "./get-channel-permissions-for-member.js";
import { getChannelPermissionsForRoleTool } from "./get-channel-permissions-for-role.js";
import { getGatewayUrlTool } from "./get-gateway-url.js";
import { getGuildPermissionsForMemberTool } from "./get-guild-permissions-for-member.js";
import { getGuildPermissionsForRoleTool } from "./get-guild-permissions-for-role.js";
import { getInviteTargetUsersTool } from "./get-invite-target-users.js";
import { getLobbyTool } from "./get-lobby.js";
import { getSkuSubscriptionTool } from "./get-sku-subscription.js";
import { getStickerPackTool } from "./get-sticker-pack.js";
import { getVoiceStateTool } from "./get-voice-state.js";
import { linkLobbyChannelTool } from "./link-lobby-channel.js";
import { listJoinedPrivateArchivedThreadsTool } from "./list-joined-private-archived-threads.js";
import { listLobbyMessagesTool } from "./list-lobby-messages.js";
import { listPollAnswerVotersTool } from "./list-poll-answer-voters.js";
import { listSkuSubscriptionsTool } from "./list-sku-subscriptions.js";
import { removeInviteTargetUserTool } from "./remove-invite-target-user.js";
import { removeLobbyMemberTool } from "./remove-lobby-member.js";
import { searchGuildMessagesTool } from "./search-guild-messages.js";
import { sendLobbyMessageTool } from "./send-lobby-message.js";
import { setLobbyMemberTool } from "./set-lobby-member.js";
import { setLobbyMessageModerationMetadataTool } from "./set-lobby-message-moderation-metadata.js";
import { setStageVoiceStateTool } from "./set-stage-voice-state.js";

/** Less common endpoints: computed permissions, polls, subscriptions, lobbies, voice states, invite targets. */
export const extendedTools: ToolFactory = (context) => [
  getGuildPermissionsForMemberTool(context),
  getGuildPermissionsForRoleTool(context),
  getChannelPermissionsForMemberTool(context),
  getChannelPermissionsForRoleTool(context),
  searchGuildMessagesTool(context),
  listPollAnswerVotersTool(context),
  listJoinedPrivateArchivedThreadsTool(context),
  getVoiceStateTool(context),
  setStageVoiceStateTool(context),
  deleteIntegrationTool(context),
  getStickerPackTool(context),
  createGuildTool(context),
  deleteGuildTool(context),
  getGatewayUrlTool(context),
  getInviteTargetUsersTool(context),
  addInviteTargetUserTool(context),
  removeInviteTargetUserTool(context),
  listSkuSubscriptionsTool(context),
  getSkuSubscriptionTool(context),
  getActivityInstanceTool(context),
  createLobbyTool(context),
  getLobbyTool(context),
  editLobbyTool(context),
  deleteLobbyTool(context),
  setLobbyMemberTool(context),
  removeLobbyMemberTool(context),
  bulkUpdateLobbyMembersTool(context),
  createLobbyMemberInviteTool(context),
  linkLobbyChannelTool(context),
  listLobbyMessagesTool(context),
  sendLobbyMessageTool(context),
  setLobbyMessageModerationMetadataTool(context),
];
