import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const editWelcomeScreenTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "edit_welcome_screen",
    title: "Edit welcome screen",
    description:
      "Enable/disable and edit the welcome screen of a community guild. welcome_channels replaces the whole list.",
    access: "write",
    input: {
      guild_id: guildIdField,
      enabled: z.boolean().optional(),
      description: z.string().max(140).optional(),
      welcome_channels: z
        .array(
          z.object({
            channel_id: snowflake,
            description: z.string().min(1).max(50),
            emoji: z.string().optional().describe("Unicode emoji."),
          }),
        )
        .max(5)
        .optional(),
    },
    handler: async ({ guild_id, enabled, description, welcome_channels }) => {
      const screen = await resolve.guild(guild_id).editWelcomeScreen({
        enabled,
        description,
        welcomeChannels: welcome_channels?.map((entry) => ({
          channel: entry.channel_id,
          description: entry.description,
          emoji: entry.emoji,
        })),
      });
      return { enabled: screen.enabled, description: screen.description };
    },
  });
