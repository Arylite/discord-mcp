import type { ToolContext } from "../../context.js";
import { fetchAllMembers } from "../../members.js";
import { guildIdField, roleRef } from "../../schemas.js";
import { serializeMember } from "../../serializers.js";
import { defineTool } from "../../tooling.js";

export const listRoleMembersTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "list_role_members",
    title: "List role members",
    description: "List all members holding a role. Requires the Server Members privileged intent.",
    access: "read",
    untrusted: true,
    input: { guild_id: guildIdField, role_id: roleRef },
    handler: async ({ guild_id, role_id }) => {
      const guild = resolve.guild(guild_id);
      await fetchAllMembers(guild);
      const role = await resolve.role(role_id, guild_id);
      return role.members.map(serializeMember);
    },
  });
