import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { defineTool, ToolError } from "../../tooling.js";

export const deleteTemplateTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "delete_template",
    title: "Delete guild template",
    description: "Delete a guild template.",
    access: "destructive",
    input: { guild_id: guildIdField, code: z.string().min(1) },
    handler: async ({ guild_id, code }) => {
      const template = (await resolve.guild(guild_id).fetchTemplates()).get(code);
      if (!template) throw new ToolError(`Template ${code} not found.`);
      await template.delete();
      return `Deleted template ${code}.`;
    },
  });
