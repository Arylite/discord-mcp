import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { lobbyId } from "./shared.js";

export const createLobbyMemberInviteTool = ({ client }: ToolContext) =>
  defineTool({
    name: "create_lobby_member_invite",
    title: "Create lobby invite",
    description: "Create an invite for a lobby member (defaults to the bot).",
    access: "write",
    input: { lobby_id: lobbyId, user_id: snowflake.optional() },
    handler: async ({ lobby_id, user_id }) => client.rest.post(Routes.lobbyMemberInvites(lobby_id, user_id ?? "@me")),
  });
