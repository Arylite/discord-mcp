import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const listEventSubscribersTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "list_event_subscribers",
    title: "List event subscribers",
    description: "List the users who marked themselves as interested in an event.",
    access: "read",
    untrusted: true,
    input: { guild_id: guildIdField, event_id: snowflake, limit: z.number().int().min(1).max(100).default(50) },
    handler: async ({ guild_id, event_id, limit }) => {
      const event = await resolve.guild(guild_id).scheduledEvents.fetch(event_id);
      const subscribers = await event.fetchSubscribers({ limit });
      return subscribers.map((entry) => ({ id: entry.user.id, username: entry.user.username }));
    },
  });
