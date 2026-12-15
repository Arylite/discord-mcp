import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const unbanMemberTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "unban_member",
    title: "Unban user",
    description: "Lift a ban.",
    access: "write",
    input: { guild_id: guildIdField, user_id: snowflake, reason: reasonField },
    handler: async ({ guild_id, user_id, reason }) => {
      await resolve.guild(guild_id).members.unban(user_id, reason);
      return `Unbanned user ${user_id}.`;
    },
  });
