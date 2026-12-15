import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const deleteEmojiTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "delete_emoji",
    title: "Delete emoji",
    description: "Permanently delete a custom emoji.",
    access: "destructive",
    input: { guild_id: guildIdField, emoji_id: snowflake, reason: reasonField },
    handler: async ({ guild_id, emoji_id, reason }) => {
      await resolve.guild(guild_id).emojis.delete(emoji_id, reason);
      return `Deleted emoji ${emoji_id}.`;
    },
  });
