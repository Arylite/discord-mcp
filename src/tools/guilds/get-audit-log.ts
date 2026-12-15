import { AuditLogEvent } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField, snowflake } from "../../schemas.js";
import { defineTool, ToolError } from "../../tooling.js";

const ACTION_NAMES = Object.keys(AuditLogEvent).filter((key) => Number.isNaN(Number(key)));

export const getAuditLogTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "get_audit_log",
    title: "Get audit log",
    description:
      "Read audit log entries (who did what, and what changed). Filter by acting user, by action_type (e.g. MemberBanAdd, MessageDelete, ChannelUpdate, RoleCreate) and by target_id; page back with before (the id of the last entry you got). Each entry lists its changes as key, old and new values. Requires the View Audit Log permission. Discord keeps 45 days.",
    access: "read",
    untrusted: true,
    input: {
      guild_id: guildIdField,
      user_id: snowflake.optional().describe("Only entries performed by this user."),
      action_type: z
        .string()
        .max(60)
        .optional()
        .describe("An audit log event name such as MemberBanAdd or MessageDelete."),
      target_id: snowflake
        .optional()
        .describe(
          "Only entries about this user, channel, role or message. Checked on the entries read, so combine it with a larger limit.",
        ),
      before: snowflake.optional().describe("Entry id: return older entries than this one."),
      after: snowflake.optional().describe("Entry id: return newer entries than this one."),
      limit: z.number().int().min(1).max(100).default(25),
    },
    handler: async ({ guild_id, user_id, action_type, target_id, before, after, limit }) => {
      const type = action_type === undefined ? undefined : AuditLogEvent[action_type as keyof typeof AuditLogEvent];
      if (action_type !== undefined && typeof type !== "number") {
        throw new ToolError(`Unknown action_type "${action_type}". Examples: ${ACTION_NAMES.slice(0, 12).join(", ")}.`);
      }
      const logs = await resolve.guild(guild_id).fetchAuditLogs({ limit, user: user_id, type, before, after });
      const entries = [...logs.entries.values()].filter((entry) => !target_id || entry.targetId === target_id);
      // Still a plain list, newest first: to read further back, pass the id of the last entry as before.
      return entries.map((entry) => ({
        id: entry.id,
        action: AuditLogEvent[entry.action],
        executor_id: entry.executorId,
        target_id: entry.targetId,
        reason: entry.reason,
        created_at: entry.createdAt.toISOString(),
        changes: entry.changes.map((change) => ({ key: change.key, old: change.old, new: change.new })),
        ...(entry.extra ? { extra: summarizeExtra(entry.extra) } : {}),
      }));
    },
  });

/** The extra info of an entry (channel, count, role...) reduced to plain ids and numbers. */
function summarizeExtra(extra: unknown): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(extra as Record<string, unknown>)) {
    if (value && typeof value === "object" && "id" in value) out[key] = String((value as { id: unknown }).id);
    else if (typeof value !== "object") out[key] = value;
  }
  return out;
}
