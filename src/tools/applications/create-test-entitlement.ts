import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { prepare } from "./shared.js";

export const createTestEntitlementTool = (ctx: ToolContext) => {
  const { client } = ctx;
  const { applicationId } = prepare(ctx);
  return defineTool({
    name: "create_test_entitlement",
    title: "Create test entitlement",
    description: "Grant a test entitlement of a SKU to a user or guild, to test premium features.",
    access: "write",
    input: { sku_id: snowflake, owner_id: snowflake, owner_type: z.enum(["guild", "user"]) },
    handler: async ({ sku_id, owner_id, owner_type }) =>
      client.rest.post(Routes.entitlements(applicationId), {
        body: { sku_id, owner_id, owner_type: owner_type === "guild" ? 1 : 2 },
      }),
  });
};
