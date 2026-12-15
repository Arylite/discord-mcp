import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { freeObject } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { lobbyId } from "./shared.js";

export const sendLobbyMessageTool = ({ client }: ToolContext) =>
  defineTool({
    name: "send_lobby_message",
    title: "Send lobby message",
    description: "Send a message to a lobby.",
    access: "write",
    input: { lobby_id: lobbyId, content: z.string().min(1).max(2000), metadata: freeObject.optional() },
    handler: async ({ lobby_id, ...body }) => client.rest.post(Routes.lobbyMessages(lobby_id), { body }),
  });
