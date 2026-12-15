import type { ToolFactory } from "../../context.js";
import { createDmChannelTool } from "./create-dm-channel.js";
import { createSoundboardSoundTool } from "./create-soundboard-sound.js";
import { deleteSoundboardSoundTool } from "./delete-soundboard-sound.js";
import { editBotProfileTool } from "./edit-bot-profile.js";
import { editGuildOnboardingTool } from "./edit-guild-onboarding.js";
import { editGuildWidgetSettingsTool } from "./edit-guild-widget-settings.js";
import { editSoundboardSoundTool } from "./edit-soundboard-sound.js";
import { followAnnouncementChannelTool } from "./follow-announcement-channel.js";
import { getGatewayInfoTool } from "./get-gateway-info.js";
import { getGuildOnboardingTool } from "./get-guild-onboarding.js";
import { getGuildPreviewTool } from "./get-guild-preview.js";
import { getGuildWidgetTool } from "./get-guild-widget.js";
import { getGuildWidgetSettingsTool } from "./get-guild-widget-settings.js";
import { getInviteTool } from "./get-invite.js";
import { getMemberVerificationFormTool } from "./get-member-verification-form.js";
import { getRoleMemberCountsTool } from "./get-role-member-counts.js";
import { getStickerTool } from "./get-sticker.js";
import { getTemplateTool } from "./get-template.js";
import { listChannelInvitesTool } from "./list-channel-invites.js";
import { listDefaultSoundboardSoundsTool } from "./list-default-soundboard-sounds.js";
import { listSoundboardSoundsTool } from "./list-soundboard-sounds.js";
import { listStickerPacksTool } from "./list-sticker-packs.js";
import { listVoiceRegionsTool } from "./list-voice-regions.js";
import { playSoundboardSoundTool } from "./play-soundboard-sound.js";
import { setBotNicknameTool } from "./set-bot-nickname.js";
import { setGuildMfaLevelTool } from "./set-guild-mfa-level.js";
import { setIncidentActionsTool } from "./set-incident-actions.js";
import { setVoiceChannelStatusTool } from "./set-voice-channel-status.js";

/** Endpoints discord.js has no high-level manager for, called through its REST client. */
export const platformTools: ToolFactory = (context) => [
  getGuildOnboardingTool(context),
  editGuildOnboardingTool(context),
  setIncidentActionsTool(context),
  listSoundboardSoundsTool(context),
  listDefaultSoundboardSoundsTool(context),
  createSoundboardSoundTool(context),
  editSoundboardSoundTool(context),
  deleteSoundboardSoundTool(context),
  playSoundboardSoundTool(context),
  setVoiceChannelStatusTool(context),
  listVoiceRegionsTool(context),
  listStickerPacksTool(context),
  getStickerTool(context),
  getGuildPreviewTool(context),
  getGuildWidgetSettingsTool(context),
  editGuildWidgetSettingsTool(context),
  getGuildWidgetTool(context),
  setGuildMfaLevelTool(context),
  getRoleMemberCountsTool(context),
  getMemberVerificationFormTool(context),
  setBotNicknameTool(context),
  editBotProfileTool(context),
  createDmChannelTool(context),
  followAnnouncementChannelTool(context),
  listChannelInvitesTool(context),
  getInviteTool(context),
  getTemplateTool(context),
  getGatewayInfoTool(context),
];
