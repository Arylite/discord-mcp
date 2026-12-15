import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const createTemplateTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "create_template",
    title: "Create guild template",
    description: "Create a shareable template of the guild's structure (channels, roles, settings).",
    access: "write",
    input: {
      guild_id: guildIdField,
      name: z.string().min(1).max(100),
      description: z.string().max(120).optional(),
    },
    handler: async ({ guild_id, name, description }) => {
      const template = await resolve.guild(guild_id).createTemplate(name, description);
      return { code: template.code, name: template.name, url: template.url };
    },
  });
