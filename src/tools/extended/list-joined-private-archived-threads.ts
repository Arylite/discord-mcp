import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { queryOf } from "./shared.js";

export const listJoinedPrivateArchivedThreadsTool = ({ client }: ToolContext) =>
  defineTool({
    name: "list_joined_private_archived_threads",
    title: "List joined private archived threads",
    description: "List archived private threads of a channel that the bot has joined.",
    access: "read",
    input: { channel_id: snowflake, limit: z.number().int().min(1).max(100).default(50) },
    handler: async ({ channel_id, limit }) =>
      client.rest.get(Routes.channelJoinedArchivedThreads(channel_id), { query: queryOf({ limit }) }),
  });
