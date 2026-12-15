import { ChannelType } from "discord.js";
import { z } from "zod";

export const CHANNEL_KINDS = {
  text: ChannelType.GuildText,
  voice: ChannelType.GuildVoice,
  category: ChannelType.GuildCategory,
  announcement: ChannelType.GuildAnnouncement,
  forum: ChannelType.GuildForum,
  stage: ChannelType.GuildStageVoice,
} as const;

export type ChannelKind = keyof typeof CHANNEL_KINDS;

export const channelKind = z.enum(Object.keys(CHANNEL_KINDS) as [ChannelKind, ...ChannelKind[]]);

/** Channel kinds that only exist on Community servers, with the closest kind available without Community. */
export const COMMUNITY_ONLY_KINDS: Readonly<Partial<Record<ChannelKind, ChannelKind>>> = {
  announcement: "text",
  forum: "text",
  stage: "voice",
};
