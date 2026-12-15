import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const deleteInviteTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "delete_invite",
    title: "Delete invite",
    description: "Revoke an invite by its code.",
    access: "destructive",
    input: { guild_id: guildIdField, code: z.string().min(1), reason: reasonField },
    handler: async ({ guild_id, code, reason }) => {
      await resolve.guild(guild_id).invites.delete(code, reason);
      return `Deleted invite ${code}.`;
    },
  });
