import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { freeObject, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { lobbyId } from "./shared.js";

export const bulkUpdateLobbyMembersTool = ({ client }: ToolContext) =>
  defineTool({
    name: "bulk_update_lobby_members",
    title: "Bulk update lobby members",
    description: "Add, update or remove up to 25 lobby members in one call (set remove_member true to remove).",
    access: "write",
    input: {
      lobby_id: lobbyId,
      members: z
        .array(
          z.object({
            id: snowflake,
            metadata: freeObject.optional(),
            flags: z.number().int().optional(),
            remove_member: z.boolean().optional(),
          }),
        )
        .min(1)
        .max(25),
    },
    handler: async ({ lobby_id, members }) => client.rest.post(Routes.lobbyMembersBulk(lobby_id), { body: members }),
  });
