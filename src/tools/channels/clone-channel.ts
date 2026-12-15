import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { channelRef, reasonField } from "../../schemas.js";
import { serializeChannel } from "../../serializers.js";
import { defineTool, ToolError } from "../../tooling.js";

export const cloneChannelTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "clone_channel",
    title: "Clone channel",
    description: "Duplicate a channel with its settings and permission overwrites.",
    access: "write",
    input: { channel_id: channelRef, name: z.string().min(1).max(100).optional(), reason: reasonField },
    handler: async ({ channel_id, name, reason }) => {
      const channel = await resolve.channel(channel_id);
      if (channel.isThread()) throw new ToolError("Threads cannot be cloned.");
      return serializeChannel(await channel.clone({ name, reason }));
    },
  });
