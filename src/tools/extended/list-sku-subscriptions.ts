import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { queryOf } from "./shared.js";

export const listSkuSubscriptionsTool = ({ client }: ToolContext) =>
  defineTool({
    name: "list_sku_subscriptions",
    title: "List SKU subscriptions",
    description: "List the subscriptions of a SKU of the application, optionally for one user.",
    access: "read",
    input: {
      sku_id: snowflake,
      user_id: snowflake.optional(),
      limit: z.number().int().min(1).max(100).default(50),
    },
    handler: async ({ sku_id, user_id, limit }) =>
      client.rest.get(Routes.skuSubscriptions(sku_id), { query: queryOf({ user_id, limit }) }),
  });
