import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { guildIdField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const getScheduledEventTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "get_scheduled_event",
    title: "Get scheduled event",
    description: "Get one scheduled event by id, with the number of interested users.",
    access: "read",
    untrusted: true,
    input: { guild_id: guildIdField, event_id: snowflake },
    handler: async ({ guild_id, event_id }) =>
      client.rest.get(Routes.guildScheduledEvent(resolve.guild(guild_id).id, event_id), {
        query: new URLSearchParams({ with_user_count: "true" }),
      }),
  });
