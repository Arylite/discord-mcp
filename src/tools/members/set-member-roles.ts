import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { serializeMember } from "../../serializers.js";
import { defineTool } from "../../tooling.js";

export const setMemberRolesTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "set_member_roles",
    title: "Set member roles",
    description: "Replace ALL roles of a member with the given list.",
    access: "write",
    input: { guild_id: guildIdField, user_id: snowflake, role_ids: z.array(snowflake).max(250), reason: reasonField },
    handler: async ({ guild_id, user_id, role_ids, reason }) => {
      const member = await resolve.member(user_id, guild_id);
      return serializeMember(await member.roles.set(role_ids, reason));
    },
  });
