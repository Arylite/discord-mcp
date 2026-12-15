import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const kickMemberTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "kick_member",
    title: "Kick member",
    description: "Remove a member from the guild. They can rejoin with an invite.",
    access: "destructive",
    input: { guild_id: guildIdField, user_id: snowflake, reason: reasonField },
    handler: async ({ guild_id, user_id, reason }) => {
      const member = await resolve.member(user_id, guild_id);
      await member.kick(reason);
      return `Kicked ${member.user.username} (${user_id}).`;
    },
  });
