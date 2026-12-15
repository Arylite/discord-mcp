import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { urlToDataUri } from "../../media.js";
import { guildIdField, reasonField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const createSoundboardSoundTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "create_soundboard_sound",
    title: "Create soundboard sound",
    description: "Upload a soundboard sound from an MP3 or OGG URL (max 5.2 seconds, 512 KB).",
    access: "write",
    input: {
      guild_id: guildIdField,
      name: z.string().min(2).max(32),
      sound_url: z.url(),
      volume: z.number().min(0).max(1).optional(),
      emoji_name: z.string().optional().describe("Unicode emoji shown next to the sound."),
      reason: reasonField,
    },
    handler: async ({ guild_id, sound_url, reason, ...rest }) =>
      client.rest.post(Routes.guildSoundboardSounds(resolve.guild(guild_id).id), {
        body: { ...rest, sound: await urlToDataUri(sound_url) },
        reason,
      }),
  });
