import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const listSoundboardSoundsTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "list_soundboard_sounds",
    title: "List soundboard sounds",
    description: "List the custom soundboard sounds of a guild.",
    access: "read",
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => client.rest.get(Routes.guildSoundboardSounds(resolve.guild(guild_id).id)),
  });
