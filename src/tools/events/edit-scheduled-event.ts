import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { serializeEvent } from "../../serializers.js";
import { defineTool } from "../../tooling.js";
import { isoDate, STATUSES } from "./shared.js";

export const editScheduledEventTool = ({ resolve }: ToolContext) =>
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
  });
