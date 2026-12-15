import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { lobbyId } from "./shared.js";

export const linkLobbyChannelTool = ({ client }: ToolContext) =>
  defineTool({
    name: "link_lobby_channel",
    title: "Link lobby to channel",
    description: "Link a lobby to a guild text channel, or unlink it by omitting channel_id.",
    access: "write",
    input: { lobby_id: lobbyId, channel_id: snowflake.optional() },
    handler: async ({ lobby_id, channel_id }) =>
      client.rest.patch(Routes.lobbyChannelLinking(lobby_id), { body: { channel_id } }),
  });
