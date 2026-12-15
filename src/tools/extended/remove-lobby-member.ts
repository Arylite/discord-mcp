import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { lobbyId } from "./shared.js";

export const removeLobbyMemberTool = ({ client }: ToolContext) =>
  defineTool({
    name: "remove_lobby_member",
    title: "Remove lobby member",
    description: "Remove a user from a lobby.",
    access: "destructive",
    input: { lobby_id: lobbyId, user_id: snowflake },
    handler: async ({ lobby_id, user_id }) => {
      await client.rest.delete(Routes.lobbyMember(lobby_id, user_id));
      return `Removed ${user_id} from lobby ${lobby_id}.`;
    },
  });
