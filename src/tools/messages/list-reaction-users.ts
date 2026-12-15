import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { channelRef, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { emojiField, fetchMessage, findReaction } from "./shared.js";

export const listReactionUsersTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "list_reaction_users",
    title: "List reaction users",
    description: "List the users who reacted to a message with a given emoji.",
    access: "read",
    untrusted: true,
    input: {
      channel_id: channelRef,
      message_id: snowflake,
      emoji: emojiField,
      limit: z.number().int().min(1).max(100).default(50),
    },
    handler: async ({ channel_id, message_id, emoji, limit }) => {
      const message = await fetchMessage(await resolve.messageChannel(channel_id), message_id);
      const users = await findReaction(message, emoji).users.fetch({ limit });
      return users.map((user) => ({ id: user.id, username: user.username, bot: user.bot }));
    },
  });
