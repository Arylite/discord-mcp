import {
  type GuildScheduledEvent,
  GuildScheduledEventEntityType,
  GuildScheduledEventPrivacyLevel,
  GuildScheduledEventStatus,
} from "discord.js";
import { z } from "zod";
import type { ToolFactory } from "../context.js";
import { guildIdField, reasonField, snowflake } from "../schemas.js";
import { defineTool, ToolError } from "../tooling.js";

const ENTITY_TYPES = {
  voice: GuildScheduledEventEntityType.Voice,
  stage: GuildScheduledEventEntityType.StageInstance,
  external: GuildScheduledEventEntityType.External,
} as const;

/** Statuses an event can be moved to (Discord does not allow going back to "scheduled"). */
const STATUSES = {
  active: GuildScheduledEventStatus.Active,
  completed: GuildScheduledEventStatus.Completed,
  canceled: GuildScheduledEventStatus.Canceled,
} as const;

const isoDate = z.iso.datetime({ offset: true }).describe("ISO 8601 date-time, e.g. 2026-12-31T20:00:00Z.");

function serializeEvent(event: GuildScheduledEvent) {
  return {
    id: event.id,
    name: event.name,
    description: event.description,
    status: GuildScheduledEventStatus[event.status],
    entity_type: GuildScheduledEventEntityType[event.entityType],
    channel_id: event.channelId,
    location: event.entityMetadata?.location ?? null,
    starts_at: event.scheduledStartAt?.toISOString() ?? null,
    ends_at: event.scheduledEndAt?.toISOString() ?? null,
    interested_users: event.userCount,
    url: event.url,
  };
}

export const eventTools: ToolFactory = ({ resolve }) => [
  defineTool({
    name: "list_scheduled_events",
    title: "List scheduled events",
    description: "List the scheduled events of a guild.",
    access: "read",
    untrusted: true,
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => (await resolve.guild(guild_id).scheduledEvents.fetch()).map(serializeEvent),
  }),

  defineTool({
    name: "create_scheduled_event",
    title: "Create scheduled event",
    description:
      "Create a scheduled event. 'voice' and 'stage' events need channel_id; 'external' events need location and ends_at.",
    access: "write",
    input: {
      guild_id: guildIdField,
      name: z.string().min(1).max(100),
      entity_type: z.enum(["voice", "stage", "external"]),
      starts_at: isoDate,
      ends_at: isoDate.optional(),
      channel_id: snowflake.optional(),
      location: z.string().max(100).optional(),
      description: z.string().max(1000).optional(),
      image_url: z.url().optional(),
      reason: reasonField,
    },
    handler: async ({ guild_id, entity_type, starts_at, ends_at, channel_id, location, image_url, ...rest }) => {
      if (entity_type === "external" && (!location || !ends_at)) {
        throw new ToolError("External events require location and ends_at.");
      }
      if (entity_type !== "external" && !channel_id) {
        throw new ToolError(`${entity_type} events require channel_id.`);
      }
      const event = await resolve.guild(guild_id).scheduledEvents.create({
        ...rest,
        scheduledStartTime: starts_at,
        scheduledEndTime: ends_at,
        privacyLevel: GuildScheduledEventPrivacyLevel.GuildOnly,
        entityType: ENTITY_TYPES[entity_type],
        channel: channel_id,
        entityMetadata: location ? { location } : undefined,
        image: image_url,
      });
      return serializeEvent(event);
    },
  }),

  defineTool({
    name: "edit_scheduled_event",
    title: "Edit scheduled event",
    description: "Edit an event, or start it, complete it or cancel it by changing its status.",
    access: "write",
    input: {
      guild_id: guildIdField,
      event_id: snowflake,
      name: z.string().min(1).max(100).optional(),
      description: z.string().max(1000).optional(),
      starts_at: isoDate.optional(),
      ends_at: isoDate.optional(),
      location: z.string().max(100).optional(),
      status: z.enum(["active", "completed", "canceled"]).optional(),
      reason: reasonField,
    },
    handler: async ({ guild_id, event_id, starts_at, ends_at, location, status, ...rest }) => {
      const event = await resolve.guild(guild_id).scheduledEvents.edit(event_id, {
        ...rest,
        scheduledStartTime: starts_at,
        scheduledEndTime: ends_at,
        entityMetadata: location ? { location } : undefined,
        status: status ? STATUSES[status] : undefined,
      });
      return serializeEvent(event);
    },
  }),

  defineTool({
    name: "delete_scheduled_event",
    title: "Delete scheduled event",
    description: "Permanently delete a scheduled event.",
    access: "destructive",
    input: { guild_id: guildIdField, event_id: snowflake },
    handler: async ({ guild_id, event_id }) => {
      await resolve.guild(guild_id).scheduledEvents.delete(event_id);
      return `Deleted event ${event_id}.`;
    },
  }),

  defineTool({
    name: "list_event_subscribers",
    title: "List event subscribers",
    description: "List the users who marked themselves as interested in an event.",
    access: "read",
    input: { guild_id: guildIdField, event_id: snowflake, limit: z.number().int().min(1).max(100).default(50) },
    handler: async ({ guild_id, event_id, limit }) => {
      const event = await resolve.guild(guild_id).scheduledEvents.fetch(event_id);
      const subscribers = await event.fetchSubscribers({ limit });
      return subscribers.map((entry) => ({ id: entry.user.id, username: entry.user.username }));
    },
  }),
];
