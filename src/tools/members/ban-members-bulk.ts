import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const banMembersBulkTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "ban_members_bulk",
    title: "Ban several users",
    description: "Ban up to 200 users at once (e.g. a raid). Reports which bans succeeded and which failed.",
    access: "destructive",
    input: {
      guild_id: guildIdField,
      user_ids: z.array(snowflake).min(1).max(200),
      delete_message_seconds: z
        .number()
        .int()
        .min(0)
        .max(7 * 24 * 3600)
        .optional(),
      dry_run: z.boolean().default(false).describe("Only report who would be banned."),
      reason: reasonField,
    },
    handler: async ({ guild_id, user_ids, delete_message_seconds, dry_run, reason }) => {
      if (dry_run) return { dry_run: true, would_ban: user_ids };
      const result = await resolve
        .guild(guild_id)
        .bans.bulkCreate(user_ids, { deleteMessageSeconds: delete_message_seconds, reason });
      return { banned: result.bannedUsers, failed: result.failedUsers };
    },
  });
