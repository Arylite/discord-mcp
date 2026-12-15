import type { ToolContext } from "../../context.js";
import { channelRef, reasonField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { assertPermissionOverwritable } from "./shared.js";

export const lockChannelTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "lock_channel",
    title: "Lock channel",
    description: "Prevent @everyone from sending messages, adding reactions or writing in threads in a channel.",
    access: "write",
    input: { channel_id: channelRef, reason: reasonField },
    handler: async ({ channel_id, reason }) => {
      const channel = await resolve.channel(channel_id);
      assertPermissionOverwritable(channel);
      await channel.permissionOverwrites.edit(
        channel.guild.roles.everyone,
        { SendMessages: false, AddReactions: false, SendMessagesInThreads: false },
        { reason },
      );
      return `Locked ${channel.name}.`;
    },
  });
