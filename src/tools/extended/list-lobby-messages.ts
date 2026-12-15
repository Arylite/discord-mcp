import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { defineTool } from "../../tooling.js";
import { lobbyId, queryOf } from "./shared.js";

export const listLobbyMessagesTool = ({ client }: ToolContext) =>
  defineTool({
    name: "list_lobby_messages",
    title: "List lobby messages",
    description: "Read the recent messages of a lobby.",
    access: "read",
    untrusted: true,
    input: { lobby_id: lobbyId, limit: z.number().int().min(1).max(200).default(50) },
    handler: async ({ lobby_id, limit }) =>
      client.rest.get(Routes.lobbyMessages(lobby_id), { query: queryOf({ limit }) }),
  });
