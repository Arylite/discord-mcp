import type { ToolContext } from "../../context.js";
import { channelRef } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const sendTypingTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "send_typing",
    title: "Show typing indicator",
    description: "Make the bot appear to be typing in a channel for a few seconds.",
    access: "write",
    input: { channel_id: channelRef },
    handler: async ({ channel_id }) => {
      await (await resolve.messageChannel(channel_id)).sendTyping();
      return "Typing indicator sent.";
    },
  });
