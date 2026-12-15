import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const editTemplateTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "edit_template",
    title: "Edit guild template",
    description: "Change the name or description of a guild template.",
    access: "write",
    input: {
      guild_id: guildIdField,
      code: z.string().min(1),
      name: z.string().min(1).max(100).optional(),
      description: z.string().max(120).nullable().optional(),
    },
    handler: async ({ guild_id, code, ...body }) =>
      client.rest.patch(Routes.guildTemplate(resolve.guild(guild_id).id, code), { body }),
  });
