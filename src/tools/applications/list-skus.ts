import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { defineTool } from "../../tooling.js";
import { prepare } from "./shared.js";

export const listSkusTool = (ctx: ToolContext) => {
  const { client } = ctx;
  const { applicationId } = prepare(ctx);
  return defineTool({
    name: "list_skus",
    title: "List SKUs",
    description: "List the premium offers (SKUs) of the application.",
    access: "read",
    input: {},
    handler: async () => client.rest.get(Routes.skus(applicationId)),
  });
};
