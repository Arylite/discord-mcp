import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField, roleRef } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const pruneMembersTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "prune_members",
    title: "Prune inactive members",
    description:
      "Kick members who have been inactive for N days and have no roles. Runs as a dry run by default and only reports how many members would be removed.",
    access: "destructive",
    input: {
      guild_id: guildIdField,
      days: z.number().int().min(1).max(30),
      include_roles: z
        .array(roleRef)
        .max(10)
        .optional()
        .describe("Also prune members who have these roles (by default only members with no role are pruned)."),
      dry_run: z.boolean().default(true),
      reason: reasonField,
    },
    handler: async ({ guild_id, days, include_roles, dry_run, reason }) => {
      const roles = include_roles
        ? await Promise.all(include_roles.map((ref) => resolve.role(ref, guild_id)))
        : undefined;
      const count = await resolve
        .guild(guild_id)
        .members.prune({ days, dry: dry_run, reason, ...(roles ? { roles } : {}) });
      return dry_run ? `${count} members would be pruned (dry run).` : `Pruned ${count} members.`;
    },
  });
