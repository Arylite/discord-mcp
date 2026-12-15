import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { channelRef, snowflake } from "../../schemas.js";
import { defineTool, ToolError } from "../../tooling.js";

export const bulkDeleteMessagesTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "bulk_delete_messages",
    title: "Bulk delete messages",
    description:
      "Delete messages of a channel in one request: either the most recent `count` (2-100), or the exact `message_ids` you give (2-100, for example the hits of search_messages). Messages older than 14 days are skipped by Discord. Give one of the two.",
    access: "destructive",
    input: {
      channel_id: channelRef,
      count: z.number().int().min(2).max(100).optional(),
      message_ids: z.array(snowflake).min(2).max(100).optional(),
    },
    handler: async ({ channel_id, count, message_ids }) => {
      if ((count === undefined) === (message_ids === undefined)) {
        throw new ToolError("Give exactly one of count or message_ids.");
      }
      const channel = await resolve.messageChannel(channel_id);
      const deleted = await channel.bulkDelete(message_ids ?? (count as number), true);
      const skipped = message_ids ? message_ids.length - deleted.size : 0;
      return `Deleted ${deleted.size} messages.${skipped > 0 ? ` ${skipped} were not deleted (older than 14 days, or already gone).` : ""}`;
    },
  });
