import type { ToolContext } from "../../context.js";
import { channelRef, reasonField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { assertPermissionOverwritable } from "./shared.js";

export const unlockChannelTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "unlock_channel",
    title: "Unlock channel",
    description: "Undo lock_channel: @everyone goes back to the inherited permissions for messages and reactions.",
    access: "write",
    input: { channel_id: channelRef, reason: reasonField },
    handler: async ({ channel_id, reason }) => {
      const channel = await resolve.channel(channel_id);
      assertPermissionOverwritable(channel);
      await channel.permissionOverwrites.edit(
        channel.guild.roles.everyone,
        { SendMessages: null, AddReactions: null, SendMessagesInThreads: null },
        { reason },
      );
      return `Unlocked ${channel.name}.`;
    },
  });
