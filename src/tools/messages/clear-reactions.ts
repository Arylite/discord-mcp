import type { ToolContext } from "../../context.js";
import { channelRef, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { emojiField, fetchMessage, findReaction } from "./shared.js";

export const clearReactionsTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "clear_reactions",
    title: "Clear reactions",
    description: "Remove all reactions from a message, or all reactions of one emoji when emoji is given.",
    access: "destructive",
    input: { channel_id: channelRef, message_id: snowflake, emoji: emojiField.optional() },
    handler: async ({ channel_id, message_id, emoji }) => {
      const message = await fetchMessage(await resolve.messageChannel(channel_id), message_id);
      if (emoji) await findReaction(message, emoji).remove();
      else await message.reactions.removeAll();
      return emoji ? `Removed all ${emoji} reactions.` : "Removed all reactions.";
    },
  });
