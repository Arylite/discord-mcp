import type { ToolContext } from "../../context.js";
import { channelRef, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { emojiField, fetchMessage, findReaction } from "./shared.js";

export const removeReactionTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "remove_reaction",
    title: "Remove reaction",
    description:
      "Remove the bot's own reaction, or another user's reaction when user_id is given (requires Manage Messages).",
    access: "write",
    input: {
      channel_id: channelRef,
      message_id: snowflake,
      emoji: emojiField,
      user_id: snowflake.optional(),
    },
    handler: async ({ channel_id, message_id, emoji, user_id }) => {
      const message = await fetchMessage(await resolve.messageChannel(channel_id), message_id);
      await findReaction(message, emoji).users.remove(user_id ?? client.user.id);
      return `Removed reaction ${emoji}.`;
    },
  });
