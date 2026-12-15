import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { defineTool, ImageResult } from "../../tooling.js";

export const getGuildWidgetImageTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "get_guild_widget_image",
    title: "Get guild widget image",
    description: "Render the guild's widget banner as a PNG image (the widget must be enabled).",
    access: "read",
    input: {
      guild_id: guildIdField,
      style: z.enum(["shield", "banner1", "banner2", "banner3", "banner4"]).default("shield"),
    },
    handler: async ({ guild_id, style }) => {
      const bytes = await client.rest.get(Routes.guildWidgetImage(resolve.guild(guild_id).id), {
        query: new URLSearchParams({ style }),
      });
      return new ImageResult(bytes as Uint8Array, "image/png");
    },
  });
