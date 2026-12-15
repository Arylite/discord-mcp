import { AuditLogEvent } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const getAuditLogTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "get_audit_log",
    title: "Get audit log",
    description:
      "Read recent audit log entries (who did what). Optionally filter by acting user. Requires the View Audit Log permission.",
    access: "read",
    untrusted: true,
    input: {
      guild_id: guildIdField,
      user_id: snowflake.optional().describe("Only entries performed by this user."),
      limit: z.number().int().min(1).max(100).default(25),
    },
    handler: async ({ guild_id, user_id, limit }) => {
      const logs = await resolve.guild(guild_id).fetchAuditLogs({ limit, user: user_id });
      return logs.entries.map((entry) => ({
        id: entry.id,
        action: AuditLogEvent[entry.action],
        executor_id: entry.executorId,
        target_id: entry.targetId,
        reason: entry.reason,
        created_at: entry.createdAt.toISOString(),
      }));
    },
  });
