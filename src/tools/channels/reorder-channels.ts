import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { channelRef, guildIdField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { applyChannelOrder } from "./order.js";

export const reorderChannelsTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "reorder_channels",
    title: "Reorder channels",
    description:
      "Set the order of channels by listing them: each group names a category (or null for channels without one) and the channels it should contain, first = top. Channels are moved into the category if needed; Discord always shows text-like channels before voice-like ones, so each kind is numbered separately. category_order optionally orders the categories themselves. Channels and categories can be given by id or name. The reply reports the order Discord actually applied and any channel that is not where you asked.",
    access: "write",
    input: {
      guild_id: guildIdField,
      order: z
        .array(
          z.object({
            category: channelRef.nullable().describe("Category id or name, null for channels without a category."),
            channels: z.array(channelRef).min(1).max(100),
          }),
        )
        .max(50)
        .default([]),
      category_order: z.array(channelRef).max(50).optional().describe("Categories, first = top."),
    },
    handler: async ({ guild_id, order, category_order }) =>
      applyChannelOrder(resolve, resolve.guild(guild_id), order, category_order),
  });
