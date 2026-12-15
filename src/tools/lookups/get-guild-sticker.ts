import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { guildIdField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const getGuildStickerTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "get_guild_sticker",
    title: "Get guild sticker",
    description: "Get one custom sticker of a guild by id.",
    access: "read",
    input: { guild_id: guildIdField, sticker_id: snowflake },
    handler: async ({ guild_id, sticker_id }) =>
      client.rest.get(Routes.guildSticker(resolve.guild(guild_id).id, sticker_id)),
  });
