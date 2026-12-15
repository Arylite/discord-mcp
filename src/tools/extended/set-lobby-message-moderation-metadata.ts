import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { freeObject, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { lobbyId } from "./shared.js";

export const setLobbyMessageModerationMetadataTool = ({ client }: ToolContext) =>
  defineTool({
    name: "set_lobby_message_moderation_metadata",
    title: "Set lobby message moderation metadata",
    description: "Attach moderation metadata (string key/values) to a lobby message.",
    access: "write",
    input: { lobby_id: lobbyId, message_id: snowflake, metadata: freeObject },
    handler: async ({ lobby_id, message_id, metadata }) =>
      client.rest.put(Routes.lobbyMessageModerationMetadata(lobby_id, message_id), { body: metadata }),
  });
