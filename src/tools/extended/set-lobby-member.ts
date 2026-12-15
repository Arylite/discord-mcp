import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { freeObject, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { lobbyId } from "./shared.js";

export const setLobbyMemberTool = ({ client }: ToolContext) =>
  defineTool({
    name: "set_lobby_member",
    title: "Add or update lobby member",
    description: "Add a user to a lobby or update their metadata and flags.",
    access: "write",
    input: {
      lobby_id: lobbyId,
      user_id: snowflake,
      metadata: freeObject.optional(),
      flags: z.number().int().optional(),
    },
    handler: async ({ lobby_id, user_id, ...body }) => client.rest.put(Routes.lobbyMember(lobby_id, user_id), { body }),
  });
