import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { defineTool } from "../../tooling.js";
import { prepare } from "./shared.js";

export const getRoleConnectionMetadataTool = (ctx: ToolContext) => {
  const { client } = ctx;
  const { applicationId } = prepare(ctx);
  return defineTool({
    name: "get_role_connection_metadata",
    title: "Get role connection metadata",
    description: "Read the linked-role metadata schema of the application.",
    access: "read",
    input: {},
    handler: async () => client.rest.get(Routes.applicationRoleConnectionMetadata(applicationId)),
  });
};
