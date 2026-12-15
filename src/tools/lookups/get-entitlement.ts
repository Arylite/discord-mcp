import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { prepare } from "./shared.js";

export const getEntitlementTool = (ctx: ToolContext) => {
  const { client } = ctx;
  const { applicationId } = prepare(ctx);
  return defineTool({
    name: "get_entitlement",
    title: "Get entitlement",
    description: "Get one entitlement by id.",
    access: "read",
    input: { entitlement_id: snowflake },
    handler: async ({ entitlement_id }) => client.rest.get(Routes.entitlement(applicationId, entitlement_id)),
  });
};
