import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { serializeEmoji } from "./shared.js";

export const editEmojiTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "edit_emoji",
    title: "Edit emoji",
    description: "Rename a custom emoji or change the roles allowed to use it.",
    access: "write",
    input: {
      guild_id: guildIdField,
      emoji_id: snowflake,
      name: z.string().min(2).max(32).optional(),
      role_ids: z.array(snowflake).optional(),
      reason: reasonField,
    },
    handler: async ({ guild_id, emoji_id, name, role_ids, reason }) => {
      const emoji = await resolve.guild(guild_id).emojis.fetch(emoji_id);
      return serializeEmoji(await emoji.edit({ name, roles: role_ids, reason }));
    },
  });
