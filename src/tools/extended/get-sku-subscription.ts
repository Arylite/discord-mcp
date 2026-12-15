import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const getSkuSubscriptionTool = ({ client }: ToolContext) =>
  defineTool({
    name: "get_sku_subscription",
    title: "Get SKU subscription",
    description: "Read one subscription of a SKU.",
    access: "read",
    input: { sku_id: snowflake, subscription_id: snowflake },
    handler: async ({ sku_id, subscription_id }) => client.rest.get(Routes.skuSubscription(sku_id, subscription_id)),
  });
