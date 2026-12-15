import { GuildScheduledEventEntityType, GuildVerificationLevel, type PermissionFlagsBits } from "discord.js";
import { z } from "zod";

export const isoDate = z.iso.datetime({ offset: true }).describe("ISO 8601 date-time, e.g. 2026-12-31T20:00:00Z.");

export const ENTITY_TYPES = {
  voice: GuildScheduledEventEntityType.Voice,
  stage: GuildScheduledEventEntityType.StageInstance,
  external: GuildScheduledEventEntityType.External,
} as const;

export const VERIFICATION_ORDER = [
  GuildVerificationLevel.None,
  GuildVerificationLevel.Low,
  GuildVerificationLevel.Medium,
  GuildVerificationLevel.High,
  GuildVerificationLevel.VeryHigh,
];

/** Permissions worth listing when reviewing who can change or moderate the server. */

export const POWERFUL_PERMISSIONS = [
  "Administrator",
  "ManageGuild",
  "ManageRoles",
  "ManageChannels",
  "ManageWebhooks",
  "BanMembers",
  "KickMembers",
  "ManageMessages",
  "MentionEveryone",
  "ModerateMembers",
] as const satisfies readonly (keyof typeof PermissionFlagsBits)[];

export function isMutableFeature(feature: string): boolean {
  return ["COMMUNITY", "DISCOVERABLE", "INVITES_DISABLED", "RAID_ALERTS_DISABLED"].includes(feature);
}
