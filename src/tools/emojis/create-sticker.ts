import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { downloadPublicFile } from "../../media.js";
import { guildIdField, reasonField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { serializeSticker } from "./shared.js";

export const createStickerTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "create_sticker",
    title: "Create sticker",
    description: "Create a custom sticker from an image URL (PNG, APNG or Lottie JSON, max 512 KB).",
    access: "write",
    input: {
      guild_id: guildIdField,
      name: z.string().min(2).max(30),
      image_url: z.url(),
      tags: z.string().min(2).max(200).describe("Autocomplete tag, usually the name of a related emoji."),
      description: z.string().max(100).optional(),
      reason: reasonField,
    },
    handler: async ({ guild_id, name, image_url, tags, description, reason }) =>
      serializeSticker(
        await resolve
          .guild(guild_id)
          .stickers.create({ file: (await downloadPublicFile(image_url)).bytes, name, tags, description, reason }),
      ),
  });
