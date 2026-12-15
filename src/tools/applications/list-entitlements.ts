import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { prepare } from "./shared.js";

export const listEntitlementsTool = (ctx: ToolContext) => {
  const { client } = ctx;
  const { applicationId } = prepare(ctx);
  return defineTool({
    name: "list_entitlements",
    title: "List entitlements",
    description: "List purchases/entitlements of the application, optionally filtered.",
    access: "read",
    input: {
      user_id: snowflake.optional(),
      guild_id: snowflake.optional(),
      sku_ids: z.array(snowflake).optional(),
      exclude_ended: z.boolean().optional(),
      limit: z.number().int().min(1).max(100).default(50),
    },
    handler: async ({ user_id, guild_id, sku_ids, exclude_ended, limit }) => {
      const query = new URLSearchParams({ limit: String(limit) });
      if (user_id) query.set("user_id", user_id);
      if (guild_id) query.set("guild_id", guild_id);
      if (sku_ids?.length) query.set("sku_ids", sku_ids.join(","));
      if (exclude_ended !== undefined) query.set("exclude_ended", String(exclude_ended));
      return client.rest.get(Routes.entitlements(applicationId), { query });
    },
  });
};
