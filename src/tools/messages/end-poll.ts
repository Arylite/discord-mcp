import type { ToolContext } from "../../context.js";
import { channelRef, snowflake } from "../../schemas.js";
import { defineTool, ToolError } from "../../tooling.js";
import { fetchMessage } from "./shared.js";

export const endPollTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "end_poll",
    title: "End poll",
    description: "End a poll immediately (only polls created by the bot).",
    access: "write",
    input: { channel_id: channelRef, message_id: snowflake },
    handler: async ({ channel_id, message_id }) => {
      const message = await fetchMessage(await resolve.messageChannel(channel_id), message_id);
      if (!message.poll) throw new ToolError(`Message ${message_id} is not a poll.`);
      await message.poll.end();
      return `Ended poll ${message_id}.`;
    },
  });
