import type { ToolContext } from "../../context.js";
import { channelRef, snowflake } from "../../schemas.js";
import { serializeMessage } from "../../serializers.js";
import { defineTool } from "../../tooling.js";
import { fetchMessage } from "./shared.js";

export const crosspostMessageTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "crosspost_message",
    title: "Publish announcement",
    description: "Publish a message of an announcement channel to all the channels following it.",
    access: "write",
    input: { channel_id: channelRef, message_id: snowflake },
    handler: async ({ channel_id, message_id }) => {
      const message = await fetchMessage(await resolve.messageChannel(channel_id), message_id);
      return serializeMessage(await message.crosspost());
    },
  });
