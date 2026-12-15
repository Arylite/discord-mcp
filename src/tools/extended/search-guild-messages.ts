import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { queryOf } from "./shared.js";

export const searchGuildMessagesTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "search_guild_messages",
    title: "Search guild messages",
    description: "Server-side message search across a guild (when available to the bot). Filters are optional.",
    access: "read",
    untrusted: true,
    input: {
      guild_id: guildIdField,
      content: z.string().min(1).optional(),
      author_id: snowflake.optional(),
      channel_id: snowflake.optional(),
      limit: z.number().int().min(1).max(25).default(25),
      offset: z.number().int().min(0).optional(),
    },
    handler: async ({ guild_id, ...filters }) =>
      client.rest.get(Routes.guildMessagesSearch(resolve.guild(guild_id).id), { query: queryOf(filters) }),
  });
