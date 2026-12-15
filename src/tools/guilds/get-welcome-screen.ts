import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const getWelcomeScreenTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "get_welcome_screen",
    title: "Get welcome screen",
    description: "Read the welcome screen of a community guild.",
    access: "read",
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => {
      const screen = await resolve.guild(guild_id).fetchWelcomeScreen();
      return {
        enabled: screen.enabled,
        description: screen.description,
        channels: screen.welcomeChannels.map((entry) => ({
          channel_id: entry.channelId,
          description: entry.description,
          emoji: entry.emoji?.name ?? null,
        })),
      };
    },
  });
