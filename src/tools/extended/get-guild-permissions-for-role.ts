import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { guildIdField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const getGuildPermissionsForRoleTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "get_guild_permissions_for_role",
    title: "Get computed guild permissions of a role",
    description: "Ask Discord for the permissions granted by a role in the guild.",
    access: "read",
    input: { guild_id: guildIdField, role_id: snowflake },
    handler: async ({ guild_id, role_id }) =>
      client.rest.get(Routes.guildPermissionsRole(resolve.guild(guild_id).id, role_id)),
  });
