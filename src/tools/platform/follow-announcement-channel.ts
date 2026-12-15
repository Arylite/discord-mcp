import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const followAnnouncementChannelTool = ({ client }: ToolContext) =>
  defineTool({
    name: "follow_announcement_channel",
    title: "Follow announcement channel",
    description: "Make an announcement channel's posts appear in another channel of your guild.",
    access: "write",
    input: { announcement_channel_id: snowflake, target_channel_id: snowflake },
    handler: async ({ announcement_channel_id, target_channel_id }) =>
      client.rest.post(Routes.channelFollowers(announcement_channel_id), {
        body: { webhook_channel_id: target_channel_id },
      }),
  });
