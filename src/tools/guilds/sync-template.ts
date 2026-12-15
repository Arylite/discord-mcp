import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { defineTool, ToolError } from "../../tooling.js";

export const syncTemplateTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "sync_template",
    title: "Sync guild template",
    description: "Update a template so it reflects the guild's current structure.",
    access: "write",
    input: { guild_id: guildIdField, code: z.string().min(1) },
    handler: async ({ guild_id, code }) => {
      const template = (await resolve.guild(guild_id).fetchTemplates()).get(code);
      if (!template) throw new ToolError(`Template ${code} not found.`);
      const synced = await template.sync();
      return { code: synced.code, name: synced.name, url: synced.url };
    },
  });
