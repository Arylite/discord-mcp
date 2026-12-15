import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const deleteSoundboardSoundTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "delete_soundboard_sound",
    title: "Delete soundboard sound",
    description: "Delete a custom soundboard sound.",
    access: "destructive",
    input: { guild_id: guildIdField, sound_id: snowflake, reason: reasonField },
    handler: async ({ guild_id, sound_id, reason }) => {
      await client.rest.delete(Routes.guildSoundboardSound(resolve.guild(guild_id).id, sound_id), { reason });
      return `Deleted sound ${sound_id}.`;
    },
  });
