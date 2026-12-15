import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const banMemberTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "ban_member",
    title: "Ban user",
    description:
      "Ban a user from the guild, optionally deleting their recent messages. Works on users who already left.",
    access: "destructive",
    input: {
      guild_id: guildIdField,
      user_id: snowflake,
      delete_message_seconds: z
        .number()
        .int()
        .min(0)
        .max(7 * 24 * 3600)
        .optional()
        .describe("Delete messages sent in this many seconds before the ban (max 7 days)."),
      reason: reasonField,
    },
    handler: async ({ guild_id, user_id, delete_message_seconds, reason }) => {
      await resolve.guild(guild_id).members.ban(user_id, { deleteMessageSeconds: delete_message_seconds, reason });
      return `Banned user ${user_id}.`;
    },
  });
