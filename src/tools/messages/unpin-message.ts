import type { ToolContext } from "../../context.js";
import { channelRef, reasonField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { fetchMessage } from "./shared.js";

export const unpinMessageTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "unpin_message",
    title: "Unpin message",
    description: "Unpin a message.",
    access: "write",
    input: { channel_id: channelRef, message_id: snowflake, reason: reasonField },
    handler: async ({ channel_id, message_id, reason }) => {
      await (await fetchMessage(await resolve.messageChannel(channel_id), message_id)).unpin(reason);
      return `Unpinned message ${message_id}.`;
    },
  });
