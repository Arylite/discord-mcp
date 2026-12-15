import type { ToolContext } from "../../context.js";
import { channelRef, guildIdField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const getMemberPermissionsTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "get_member_permissions",
    title: "Get member permissions",
    description: "List the permissions a member has in the guild, or in a specific channel when channel_id is given.",
    access: "read",
    input: { guild_id: guildIdField, user_id: snowflake, channel_id: channelRef.optional() },
    handler: async ({ guild_id, user_id, channel_id }) => {
      const member = await resolve.member(user_id, guild_id);
      const permissions = channel_id ? member.permissionsIn(await resolve.channel(channel_id)) : member.permissions;
      return permissions.toArray();
    },
  });
