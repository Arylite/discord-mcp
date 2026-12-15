import type { ToolContext } from "../../context.js";
import { guildIdField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const deleteScheduledEventTool = ({ resolve }: ToolContext) =>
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
  });
