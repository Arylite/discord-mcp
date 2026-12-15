import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { prepare } from "./shared.js";

export const deleteTestEntitlementTool = (ctx: ToolContext) => {
  const { client } = ctx;
  const { applicationId } = prepare(ctx);
  return defineTool({
    name: "delete_test_entitlement",
    title: "Delete test entitlement",
    description: "Delete a test entitlement.",
    access: "destructive",
    input: { entitlement_id: snowflake },
    handler: async ({ entitlement_id }) => {
      await client.rest.delete(Routes.entitlement(applicationId, entitlement_id));
      return `Deleted entitlement ${entitlement_id}.`;
    },
  });
};
