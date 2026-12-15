import { GuildScheduledEventPrivacyLevel } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { channelRef, guildIdField, reasonField } from "../../schemas.js";
import { serializeEvent } from "../../serializers.js";
import { defineTool, ToolError } from "../../tooling.js";
import { ENTITY_TYPES, isoDate } from "./shared.js";

export const createScheduledEventsBulkTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "create_scheduled_events_bulk",
    title: "Create several scheduled events",
    description:
      "Create many scheduled events in one call, each optionally repeated (repeat_every_days + repeat_times) for a recurring schedule. Everything is validated first; if a creation fails the events created so far are deleted. Voice and stage events need a channel (id or name); external events need location and ends_at.",
    access: "write",
    input: {
      guild_id: guildIdField,
      events: z
        .array(
          z.object({
            name: z.string().min(1).max(100),
            entity_type: z.enum(["voice", "stage", "external"]),
            starts_at: isoDate,
            ends_at: isoDate.optional(),
            channel: channelRef.optional(),
            location: z.string().max(100).optional(),
            description: z.string().max(1000).optional(),
            image_url: z.url().optional(),
            repeat_every_days: z.number().int().min(1).max(365).optional(),
            repeat_times: z
              .number()
              .int()
              .min(2)
              .max(52)
              .optional()
              .describe("Total number of occurrences, including the first."),
          }),
        )
        .min(1)
        .max(50),
      dry_run: z.boolean().default(false),
      reason: reasonField,
    },
    handler: async ({ guild_id, events, dry_run, reason }) => {
      const guild = resolve.guild(guild_id);
      const planned = [];
      for (const event of events) {
        if (event.entity_type === "external" && (!event.location || !event.ends_at)) {
          throw new ToolError(
            `Event "${event.name}": external events require location and ends_at. Nothing was created.`,
          );
        }
        if (event.entity_type !== "external" && !event.channel) {
          throw new ToolError(
            `Event "${event.name}": ${event.entity_type} events require a channel. Nothing was created.`,
          );
        }
        if (Boolean(event.repeat_every_days) !== Boolean(event.repeat_times)) {
          throw new ToolError(`Event "${event.name}": repeat_every_days and repeat_times go together.`);
        }
        const channelId = event.channel ? (await resolve.channel(event.channel, guild.id)).id : undefined;
        const step = (event.repeat_every_days ?? 0) * 24 * 3600 * 1000;
        for (let index = 0; index < (event.repeat_times ?? 1); index++) {
          const shift = (date: string) => new Date(new Date(date).getTime() + index * step).toISOString();
          planned.push({
            ...event,
            channelId,
            starts_at: shift(event.starts_at),
            ends_at: event.ends_at ? shift(event.ends_at) : undefined,
          });
        }
      }
      if (planned.length > 100)
        throw new ToolError(`That expands to ${planned.length} events (maximum 100). Nothing was created.`);
      if (dry_run)
        return { dry_run: true, would_create: planned.map((e) => ({ name: e.name, starts_at: e.starts_at })) };

      const created = [];
      try {
        for (const event of planned) {
          created.push(
            await guild.scheduledEvents.create({
              name: event.name,
              scheduledStartTime: event.starts_at,
              scheduledEndTime: event.ends_at,
              privacyLevel: GuildScheduledEventPrivacyLevel.GuildOnly,
              entityType: ENTITY_TYPES[event.entity_type],
              channel: event.channelId,
              entityMetadata: event.location ? { location: event.location } : undefined,
              description: event.description,
              image: event.image_url,
              reason,
            }),
          );
        }
      } catch (error) {
        let removed = 0;
        for (const event of created)
          removed += await guild.scheduledEvents.delete(event.id).then(
            () => 1,
            () => 0,
          );
        const message = error instanceof Error ? error.message : String(error);
        throw new ToolError(
          `Creation failed: ${message}. Removed ${removed} of ${created.length} events created before the failure.`,
        );
      }
      return created.map(serializeEvent);
    },
  });
