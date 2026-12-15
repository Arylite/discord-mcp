import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { defineTool } from "../../tooling.js";

export const listStickerPacksTool = ({ client }: ToolContext) =>
  defineTool({
    name: "list_sticker_packs",
    title: "List sticker packs",
    description: "List Discord's standard (Nitro) sticker packs.",
    access: "read",
    input: {},
    handler: async () => client.rest.get(Routes.stickerPacks()),
  });
