import type { ToolFactory } from "../../context.js";
import { createEmojiTool } from "./create-emoji.js";
import { createStickerTool } from "./create-sticker.js";
import { deleteEmojiTool } from "./delete-emoji.js";
import { deleteStickerTool } from "./delete-sticker.js";
import { editEmojiTool } from "./edit-emoji.js";
import { listEmojisTool } from "./list-emojis.js";
import { listStickersTool } from "./list-stickers.js";

export const emojiTools: ToolFactory = (context) => [
  listEmojisTool(context),
  createEmojiTool(context),
  editEmojiTool(context),
  deleteEmojiTool(context),
  listStickersTool(context),
  createStickerTool(context),
  deleteStickerTool(context),
];
