import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField, roleRef } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const deleteRoleTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "delete_role",
    title: "Delete role",
    description: "Permanently delete a role. Members lose it immediately.",
    access: "destructive",
    input: { guild_id: guildIdField, role_id: roleRef, reason: reasonField },
    handler: async ({ guild_id, role_id, reason }) => {
      const role = await resolve.role(role_id, guild_id);
      await role.delete(reason);
      return `Deleted role ${role.name} (${role_id}).`;
    },
  });
