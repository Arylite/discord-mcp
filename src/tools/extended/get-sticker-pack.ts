import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const getStickerPackTool = ({ client }: ToolContext) =>
  defineTool({
    name: "get_sticker_pack",
    title: "Get sticker pack",
    description: "Get one standard sticker pack by id.",
    access: "read",
    input: { pack_id: snowflake },
    handler: async ({ pack_id }) => client.rest.get(Routes.stickerPack(pack_id)),
  });
