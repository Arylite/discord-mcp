import type { ToolContext } from "../../context.js";
import { channelRef, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { emojiField, fetchMessage } from "./shared.js";

export const addReactionTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "add_reaction",
    title: "Add reaction",
    description: "Add a reaction to a message as the bot.",
    access: "write",
    input: { channel_id: channelRef, message_id: snowflake, emoji: emojiField },
    handler: async ({ channel_id, message_id, emoji }) => {
      await (await fetchMessage(await resolve.messageChannel(channel_id), message_id)).react(emoji);
      return `Reacted with ${emoji}.`;
    },
  });
