import { GuildScheduledEventPrivacyLevel } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { urlToDataUri } from "../../media.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { serializeEvent } from "../../serializers.js";
import { defineTool, ToolError } from "../../tooling.js";
import { ENTITY_TYPES, isoDate } from "./shared.js";

export const createScheduledEventTool = ({ resolve }: ToolContext) =>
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
        image: image_url ? await urlToDataUri(image_url) : undefined,
      });
      return serializeEvent(event);
    },
  });
