import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const getStickerTool = ({ client }: ToolContext) =>
  defineTool({
    name: "get_sticker",
    title: "Get sticker",
    description: "Get any sticker by id.",
    access: "read",
    input: { sticker_id: snowflake },
    handler: async ({ sticker_id }) => client.rest.get(Routes.sticker(sticker_id)),
  });
