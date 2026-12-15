import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField, roleRef, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { changeRoleForMembers } from "./bulk-role.js";

export const addRoleToMembersTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "add_role_to_members",
    title: "Add role to members",
    description:
      "Give one role to many members in one call (up to 100). Reports who changed, who already had it and who failed, instead of stopping at the first error. Use dry_run to preview.",
    access: "write",
    input: {
      guild_id: guildIdField,
      role_id: roleRef,
      user_ids: z.array(snowflake).min(1).max(100),
      dry_run: z.boolean().default(false),
      reason: reasonField,
    },
    handler: async ({ guild_id, role_id, user_ids, dry_run, reason }) =>
      changeRoleForMembers(resolve, guild_id, await resolve.role(role_id, guild_id), user_ids, "add", {
        dryRun: dry_run,
        reason,
      }),
  });
