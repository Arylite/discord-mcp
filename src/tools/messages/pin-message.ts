import type { ToolContext } from "../../context.js";
import { channelRef, reasonField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { fetchMessage } from "./shared.js";

export const pinMessageTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "pin_message",
    title: "Pin message",
    description: "Pin a message in its channel.",
    access: "write",
    input: { channel_id: channelRef, message_id: snowflake, reason: reasonField },
    handler: async ({ channel_id, message_id, reason }) => {
      await (await fetchMessage(await resolve.messageChannel(channel_id), message_id)).pin(reason);
      return `Pinned message ${message_id}.`;
    },
  });
