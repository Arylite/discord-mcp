import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const playSoundboardSoundTool = ({ client }: ToolContext) =>
  defineTool({
    name: "play_soundboard_sound",
    title: "Play soundboard sound",
    description: "Play a soundboard sound in a voice channel where the bot is connected.",
    access: "write",
    input: {
      channel_id: snowflake,
      sound_id: snowflake,
      source_guild_id: snowflake.optional().describe("Guild owning the sound, if not the channel's guild."),
    },
    handler: async ({ channel_id, sound_id, source_guild_id }) => {
      await client.rest.post(Routes.sendSoundboardSound(channel_id), {
        body: { sound_id, source_guild_id },
      });
      return `Played sound ${sound_id}.`;
    },
  });
