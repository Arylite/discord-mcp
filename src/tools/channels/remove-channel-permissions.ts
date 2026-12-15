import type { ToolContext } from "../../context.js";
import { channelRef, reasonField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { assertPermissionOverwritable } from "./shared.js";

export const removeChannelPermissionsTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "remove_channel_permissions",
    title: "Remove channel permission overwrite",
    description: "Delete the permission overwrite of a role or member on a channel, restoring inherited permissions.",
    access: "write",
    input: { channel_id: channelRef, target_id: snowflake, reason: reasonField },
    handler: async ({ channel_id, target_id, reason }) => {
      const channel = await resolve.channel(channel_id);
      assertPermissionOverwritable(channel);
      await channel.permissionOverwrites.delete(target_id, reason);
      return `Removed overwrite ${target_id} from ${channel.name}.`;
    },
  });
