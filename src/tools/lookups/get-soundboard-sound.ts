import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { guildIdField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const getSoundboardSoundTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "get_soundboard_sound",
    title: "Get soundboard sound",
    description: "Get one custom soundboard sound of a guild by id.",
    access: "read",
    input: { guild_id: guildIdField, sound_id: snowflake },
    handler: async ({ guild_id, sound_id }) =>
      client.rest.get(Routes.guildSoundboardSound(resolve.guild(guild_id).id, sound_id)),
  });
