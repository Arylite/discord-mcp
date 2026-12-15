import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const listTemplatesTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "list_templates",
    title: "List guild templates",
    description: "List the templates created from this guild.",
    access: "read",
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) =>
      (await resolve.guild(guild_id).fetchTemplates()).map((template) => ({
        code: template.code,
        name: template.name,
        description: template.description,
        usage_count: template.usageCount,
        url: template.url,
      })),
  });
