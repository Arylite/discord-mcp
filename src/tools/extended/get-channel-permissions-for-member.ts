import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const getChannelPermissionsForMemberTool = ({ client }: ToolContext) =>
  defineTool({
    name: "get_channel_permissions_for_member",
    title: "Get computed channel permissions of a member",
    description: "Ask Discord for the permissions a member effectively has in a channel (overwrites applied).",
    access: "read",
    input: { channel_id: snowflake, user_id: snowflake },
    handler: async ({ channel_id, user_id }) => client.rest.get(Routes.channelPermissionsMember(channel_id, user_id)),
  });
