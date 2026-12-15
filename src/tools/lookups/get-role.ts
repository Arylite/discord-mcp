import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { guildIdField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const getRoleTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "get_role",
    title: "Get role",
    description: "Get one role by id.",
    access: "read",
    input: { guild_id: guildIdField, role_id: snowflake },
    handler: async ({ guild_id, role_id }) => client.rest.get(Routes.guildRole(resolve.guild(guild_id).id, role_id)),
  });
