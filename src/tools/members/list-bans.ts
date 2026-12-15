import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { serializeBan } from "../../serializers.js";
import { defineTool } from "../../tooling.js";

export const listBansTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "list_bans",
    title: "List bans",
    description: "List banned users.",
    access: "read",
    untrusted: true,
    input: { guild_id: guildIdField, limit: z.number().int().min(1).max(1000).default(100) },
    handler: async ({ guild_id, limit }) => {
      const bans = await resolve.guild(guild_id).bans.fetch({ limit });
      return bans.map(serializeBan);
    },
  });
