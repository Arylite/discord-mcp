import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const deleteStickerTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "delete_sticker",
    title: "Delete sticker",
    description: "Permanently delete a custom sticker.",
    access: "destructive",
    input: { guild_id: guildIdField, sticker_id: snowflake, reason: reasonField },
    handler: async ({ guild_id, sticker_id, reason }) => {
      await resolve.guild(guild_id).stickers.delete(sticker_id, reason);
      return `Deleted sticker ${sticker_id}.`;
    },
  });
