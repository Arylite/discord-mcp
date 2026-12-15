import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const getRoleMemberCountsTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "get_role_member_counts",
    title: "Get role member counts",
    description: "Count the members of every role in a guild, without fetching the member list.",
    access: "read",
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => client.rest.get(Routes.guildRoleMemberCounts(resolve.guild(guild_id).id)),
  });
