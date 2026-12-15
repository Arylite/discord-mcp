import type { ToolContext } from "../../context.js";
import { channelRef, snowflake } from "../../schemas.js";
import { serializeMessage } from "../../serializers.js";
import { defineTool } from "../../tooling.js";
import { fetchMessage } from "./shared.js";

export const getMessageTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "get_message",
    title: "Get message",
    description: "Get a single message by id.",
    access: "read",
    untrusted: true,
    input: { channel_id: channelRef, message_id: snowflake },
    handler: async ({ channel_id, message_id }) =>
      serializeMessage(await fetchMessage(await resolve.messageChannel(channel_id), message_id)),
  });
