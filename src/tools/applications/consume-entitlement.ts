import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { prepare } from "./shared.js";

export const consumeEntitlementTool = (ctx: ToolContext) => {
  const { client } = ctx;
  const { applicationId } = prepare(ctx);
  return defineTool({
    name: "consume_entitlement",
    title: "Consume entitlement",
    description: "Mark a one-time purchase entitlement as consumed.",
    access: "write",
    input: { entitlement_id: snowflake },
    handler: async ({ entitlement_id }) => {
      await client.rest.post(Routes.consumeEntitlement(applicationId, entitlement_id));
      return `Consumed entitlement ${entitlement_id}.`;
    },
  });
};
