import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { guildIdField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const getGuildPermissionsForMemberTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "get_guild_permissions_for_member",
    title: "Get computed guild permissions of a member",
    description: "Ask Discord for the permissions a member effectively has in the guild (roles resolved).",
    access: "read",
    input: { guild_id: guildIdField, user_id: snowflake },
    handler: async ({ guild_id, user_id }) =>
      client.rest.get(Routes.guildPermissionsMember(resolve.guild(guild_id).id, user_id)),
  });
