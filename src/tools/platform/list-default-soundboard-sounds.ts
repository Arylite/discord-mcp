import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { defineTool } from "../../tooling.js";

export const listDefaultSoundboardSoundsTool = ({ client }: ToolContext) =>
  defineTool({
    name: "list_default_soundboard_sounds",
    title: "List default soundboard sounds",
    description: "List Discord's built-in soundboard sounds.",
    access: "read",
    input: {},
    handler: async () => client.rest.get(Routes.soundboardDefaultSounds()),
  });
