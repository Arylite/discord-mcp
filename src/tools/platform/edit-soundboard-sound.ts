import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const editSoundboardSoundTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "edit_soundboard_sound",
    title: "Edit soundboard sound",
    description: "Rename a soundboard sound or change its volume or emoji.",
    access: "write",
    input: {
      guild_id: guildIdField,
      sound_id: snowflake,
      name: z.string().min(2).max(32).optional(),
      volume: z.number().min(0).max(1).optional(),
      emoji_name: z.string().nullable().optional(),
      reason: reasonField,
    },
    handler: async ({ guild_id, sound_id, reason, ...body }) =>
      client.rest.patch(Routes.guildSoundboardSound(resolve.guild(guild_id).id, sound_id), { body, reason }),
  });
