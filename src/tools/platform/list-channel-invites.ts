import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const listChannelInvitesTool = ({ client }: ToolContext) =>
  defineTool({
    name: "list_channel_invites",
    title: "List channel invites",
    description: "List the active invites of one channel.",
    access: "read",
    input: { channel_id: snowflake },
    handler: async ({ channel_id }) => client.rest.get(Routes.channelInvites(channel_id)),
  });
