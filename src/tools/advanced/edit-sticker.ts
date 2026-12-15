import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const editStickerTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "edit_sticker",
    title: "Edit sticker",
    description: "Rename a custom sticker or change its description or tags.",
    access: "write",
    input: {
      guild_id: guildIdField,
      sticker_id: snowflake,
      name: z.string().min(2).max(30).optional(),
      description: z.string().max(100).nullable().optional(),
      tags: z.string().min(2).max(200).optional(),
      reason: reasonField,
    },
    handler: async ({ guild_id, sticker_id, reason, ...body }) =>
      client.rest.patch(Routes.guildSticker(resolve.guild(guild_id).id, sticker_id), { body, reason }),
  });
