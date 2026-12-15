import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { serializeSticker } from "./shared.js";

export const listStickersTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "list_stickers",
    title: "List stickers",
    description: "List the custom stickers of a guild.",
    access: "read",
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => (await resolve.guild(guild_id).stickers.fetch()).map(serializeSticker),
  });
