import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField, roleRef, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const addRoleToMemberTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "add_role_to_member",
    title: "Add role to member",
    description: "Give a role to a member.",
    access: "write",
    input: { guild_id: guildIdField, user_id: snowflake, role_id: roleRef, reason: reasonField },
    handler: async ({ guild_id, user_id, role_id, reason }) => {
      const member = await resolve.member(user_id, guild_id);
      const role = await resolve.role(role_id, guild_id);
      await member.roles.add(role, reason);
      return `Added role ${role.name} to ${member.user.username}.`;
    },
  });
