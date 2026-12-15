import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const getChannelPermissionsForRoleTool = ({ client }: ToolContext) =>
  defineTool({
    name: "get_channel_permissions_for_role",
    title: "Get computed channel permissions of a role",
    description: "Ask Discord for the permissions a role effectively has in a channel (overwrites applied).",
    access: "read",
    input: { channel_id: snowflake, role_id: snowflake },
    handler: async ({ channel_id, role_id }) => client.rest.get(Routes.channelPermissionsRole(channel_id, role_id)),
  });
