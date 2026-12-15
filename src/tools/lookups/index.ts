import type { ToolFactory } from "../../context.js";
import { getApplicationCommandTool } from "./get-application-command.js";
import { getApplicationEmojiTool } from "./get-application-emoji.js";
import { getAutomodRuleTool } from "./get-automod-rule.js";
import { getEmojiTool } from "./get-emoji.js";
import { getEntitlementTool } from "./get-entitlement.js";
import { getGuildStickerTool } from "./get-guild-sticker.js";
import { getGuildWidgetImageTool } from "./get-guild-widget-image.js";
import { getRoleTool } from "./get-role.js";
import { getScheduledEventTool } from "./get-scheduled-event.js";
import { getSoundboardSoundTool } from "./get-soundboard-sound.js";
import { getStageInstanceTool } from "./get-stage-instance.js";
import { getThreadMemberTool } from "./get-thread-member.js";
import { getWebhookTool } from "./get-webhook.js";
import { getWebhookMessageTool } from "./get-webhook-message.js";

/** Single-resource reads: cheaper than listing everything when you already know the id. */
export const lookupTools: ToolFactory = (context) => [
  getRoleTool(context),
  getEmojiTool(context),
  getGuildStickerTool(context),
  getAutomodRuleTool(context),
  getScheduledEventTool(context),
  getStageInstanceTool(context),
  getThreadMemberTool(context),
  getWebhookTool(context),
  getWebhookMessageTool(context),
  getApplicationCommandTool(context),
  getApplicationEmojiTool(context),
  getEntitlementTool(context),
  getSoundboardSoundTool(context),
  getGuildWidgetImageTool(context),
];
