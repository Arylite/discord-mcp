import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { freeObject, guildIdField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const editMemberVerificationFormTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "edit_member_verification_form",
    title: "Edit membership screening",
    description:
      "Edit the membership screening (rules gate) of a community guild. form_fields, when given, replaces all fields (Discord form field objects).",
    access: "write",
    input: {
      guild_id: guildIdField,
      enabled: z.boolean().optional(),
      description: z.string().max(300).nullable().optional(),
      form_fields: z.array(freeObject).max(5).optional(),
    },
    handler: async ({ guild_id, ...body }) =>
      client.rest.patch(Routes.guildMemberVerification(resolve.guild(guild_id).id), { body }),
  });
