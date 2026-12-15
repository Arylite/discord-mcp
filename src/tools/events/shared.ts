import { GuildScheduledEventEntityType, GuildScheduledEventStatus } from "discord.js";
import { z } from "zod";

export const ENTITY_TYPES = {
  voice: GuildScheduledEventEntityType.Voice,
  stage: GuildScheduledEventEntityType.StageInstance,
  external: GuildScheduledEventEntityType.External,
} as const;

/** Statuses an event can be moved to (Discord does not allow going back to "scheduled"). */

export const STATUSES = {
  active: GuildScheduledEventStatus.Active,
  completed: GuildScheduledEventStatus.Completed,
  canceled: GuildScheduledEventStatus.Canceled,
} as const;

export const isoDate = z.iso.datetime({ offset: true }).describe("ISO 8601 date-time, e.g. 2026-12-31T20:00:00Z.");
