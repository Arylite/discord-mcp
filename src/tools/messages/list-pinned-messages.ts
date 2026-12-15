import type { ToolContext } from "../../context.js";
import { channelRef } from "../../schemas.js";
import { serializeMessage } from "../../serializers.js";
import { defineTool } from "../../tooling.js";

export const listPinnedMessagesTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "list_pinned_messages",
    title: "List pinned messages",
    description: "List the pinned messages of a channel.",
    access: "read",
    untrusted: true,
    input: { channel_id: channelRef },
    handler: async ({ channel_id }) => {
      const channel = await resolve.messageChannel(channel_id);
      return (await channel.messages.fetchPins()).items.map((pin) => serializeMessage(pin.message));
    },
  });
