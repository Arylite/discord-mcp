import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { defineTool } from "../../tooling.js";
import { lobbyId } from "./shared.js";

export const getLobbyTool = ({ client }: ToolContext) =>
  defineTool({
    name: "get_lobby",
    title: "Get lobby",
    description: "Read a lobby.",
    access: "read",
    input: { lobby_id: lobbyId },
    handler: async ({ lobby_id }) => client.rest.get(Routes.lobby(lobby_id)),
  });
