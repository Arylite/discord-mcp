import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { channelRef, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { MAX_SCAN, scanMessages } from "./shared.js";

export const purgeUserMessagesTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "purge_user_messages",
    title: "Purge a user's messages",
    description:
      "Delete the recent messages of one user in a channel (scans the latest scan_limit messages; Discord ignores messages older than 14 days).",
    access: "destructive",
    input: {
      channel_id: channelRef,
      author_id: snowflake,
      scan_limit: z.number().int().min(1).max(MAX_SCAN).default(200),
      dry_run: z.boolean().default(false).describe("Only report what would be deleted."),
    },
    handler: async ({ channel_id, author_id, scan_limit, dry_run }) => {
      const channel = await resolve.messageChannel(channel_id);
      const targets = (await scanMessages(channel, scan_limit)).filter((message) => message.author.id === author_id);
      if (dry_run) return { dry_run: true, would_delete: targets.length };
      let deleted = 0;
      for (let start = 0; start < targets.length; start += 100) {
        deleted += (await channel.bulkDelete(targets.slice(start, start + 100), true)).size;
      }
      return `Deleted ${deleted} of ${targets.length} matching messages.`;
    },
  });
