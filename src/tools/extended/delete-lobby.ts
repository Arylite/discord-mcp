import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { defineTool } from "../../tooling.js";
import { lobbyId } from "./shared.js";

export const deleteLobbyTool = ({ client }: ToolContext) =>
  defineTool({
    name: "delete_lobby",
    title: "Delete lobby",
    description: "Delete a lobby.",
    access: "destructive",
    input: { lobby_id: lobbyId },
    handler: async ({ lobby_id }) => {
      await client.rest.delete(Routes.lobby(lobby_id));
      return `Deleted lobby ${lobby_id}.`;
    },
  });
