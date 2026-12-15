import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { defineTool } from "../../tooling.js";

export const getTemplateTool = ({ client }: ToolContext) =>
  defineTool({
    name: "get_template",
    title: "Get guild template",
    description: "Resolve a guild template code.",
    access: "read",
    input: { code: z.string().min(1) },
    handler: async ({ code }) => client.rest.get(Routes.template(code)),
  });
