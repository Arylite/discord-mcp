import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { channelRef } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const bulkDeleteMessagesTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "bulk_delete_messages",
    title: "Bulk delete messages",
    description:
      "Delete the most recent 2-100 messages of a channel at once. Messages older than 14 days are skipped by Discord.",
    access: "destructive",
    input: { channel_id: channelRef, count: z.number().int().min(2).max(100) },
    handler: async ({ channel_id, count }) => {
      const channel = await resolve.messageChannel(channel_id);
      const deleted = await channel.bulkDelete(count, true);
      return `Deleted ${deleted.size} messages.`;
    },
  });
