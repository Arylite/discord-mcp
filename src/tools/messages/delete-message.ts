import type { ToolContext } from "../../context.js";
import { channelRef, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { fetchMessage } from "./shared.js";

export const deleteMessageTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "delete_message",
    title: "Delete message",
    description: "Delete a message. Deleting other people's messages requires Manage Messages.",
    access: "destructive",
    input: { channel_id: channelRef, message_id: snowflake },
    handler: async ({ channel_id, message_id }) => {
      await (await fetchMessage(await resolve.messageChannel(channel_id), message_id)).delete();
      return `Deleted message ${message_id}.`;
    },
  });
