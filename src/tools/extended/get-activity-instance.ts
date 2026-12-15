import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { defineTool } from "../../tooling.js";

export const getActivityInstanceTool = ({ client }: ToolContext) =>
  defineTool({
    name: "get_activity_instance",
    title: "Get activity instance",
    description: "Read a running instance of the application's embedded activity.",
    access: "read",
    input: { instance_id: z.string().min(1) },
    handler: async ({ instance_id }) =>
      client.rest.get(Routes.applicationActivityInstance(client.application.id, instance_id)),
  });
