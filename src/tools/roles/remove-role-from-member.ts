import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField, roleRef, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const removeRoleFromMemberTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "remove_role_from_member",
    title: "Remove role from member",
    description: "Take a role away from a member.",
    access: "write",
    input: { guild_id: guildIdField, user_id: snowflake, role_id: roleRef, reason: reasonField },
    handler: async ({ guild_id, user_id, role_id, reason }) => {
      const member = await resolve.member(user_id, guild_id);
      const role = await resolve.role(role_id, guild_id);
      await member.roles.remove(role, reason);
      return `Removed role ${role.name} from ${member.user.username}.`;
    },
  });
