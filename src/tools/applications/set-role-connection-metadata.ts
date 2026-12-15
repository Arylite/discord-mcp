import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { defineTool } from "../../tooling.js";
import { prepare } from "./shared.js";

export const setRoleConnectionMetadataTool = (ctx: ToolContext) => {
  const { client } = ctx;
  const { applicationId } = prepare(ctx);
  return defineTool({
    name: "set_role_connection_metadata",
    title: "Set role connection metadata",
    description: "Replace the application's linked-role metadata records (max 5).",
    access: "write",
    input: {
      records: z
        .array(
          z.object({
            type: z.number().int().min(1).max(8),
            key: z.string().regex(/^[a-z0-9_]{1,50}$/),
            name: z.string().min(1).max(100),
            description: z.string().min(1).max(200),
          }),
        )
        .max(5),
    },
    handler: async ({ records }) =>
      client.rest.put(Routes.applicationRoleConnectionMetadata(applicationId), { body: records }),
  });
};
