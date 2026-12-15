import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { defineTool } from "../../tooling.js";

export const editApplicationInfoTool = ({ client }: ToolContext) =>
  defineTool({
    name: "edit_application_info",
    title: "Edit application info",
    description: "Edit the bot application's description, tags or custom install URL.",
    access: "write",
    input: {
      description: z.string().max(400).optional(),
      tags: z.array(z.string().max(20)).max(5).optional(),
      custom_install_url: z.url().optional(),
    },
    handler: async (body) => client.rest.patch(Routes.currentApplication(), { body }),
  });
