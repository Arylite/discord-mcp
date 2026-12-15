import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { freeObject, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { lobbyId } from "./shared.js";

export const editLobbyTool = ({ client }: ToolContext) =>
  defineTool({
    name: "edit_lobby",
    title: "Edit lobby",
    description: "Edit a lobby's metadata, members or idle timeout.",
    access: "write",
    input: {
      lobby_id: lobbyId,
      metadata: freeObject.nullable().optional(),
      members: z
        .array(z.object({ id: snowflake, metadata: freeObject.optional(), flags: z.number().int().optional() }))
        .max(25)
        .optional(),
      idle_timeout_seconds: z.number().int().min(5).max(604800).optional(),
    },
    handler: async ({ lobby_id, ...body }) => client.rest.patch(Routes.lobby(lobby_id), { body }),
  });
