import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { serializeEvent } from "../../serializers.js";
import { defineTool } from "../../tooling.js";

export const listScheduledEventsTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "list_scheduled_events",
    title: "List scheduled events",
    description: "List the scheduled events of a guild.",
    access: "read",
    untrusted: true,
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => (await resolve.guild(guild_id).scheduledEvents.fetch()).map(serializeEvent),
  });
