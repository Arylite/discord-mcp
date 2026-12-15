import type { ToolContext } from "../../context.js";
import { guildIdField, snowflake } from "../../schemas.js";
import { serializeMember } from "../../serializers.js";
import { defineTool } from "../../tooling.js";

export const getMemberTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "get_member",
    title: "Get member",
    description: "Get a guild member by user id, including roles and timeout status.",
    access: "read",
    untrusted: true,
    input: { guild_id: guildIdField, user_id: snowflake },
    handler: async ({ guild_id, user_id }) => serializeMember(await resolve.member(user_id, guild_id)),
  });
