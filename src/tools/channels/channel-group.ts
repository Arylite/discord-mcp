import { ChannelType } from "discord.js";

/**
 * Discord shows the text-like channels of a category first, then the voice-like ones, and numbers
 * the positions of each group separately. Categories are ordered among themselves.
 */
export type ChannelGroup = "category" | "text" | "voice";

export function channelGroup(type: ChannelType): ChannelGroup {
  if (type === ChannelType.GuildCategory) return "category";
  return type === ChannelType.GuildVoice || type === ChannelType.GuildStageVoice ? "voice" : "text";
}
