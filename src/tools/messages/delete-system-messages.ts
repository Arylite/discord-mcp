import { MessageType } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { channelRef } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { DEFAULT_SYSTEM_TYPES, MAX_SCAN, messageTypeName, scanMessages } from "./shared.js";

export const deleteSystemMessagesTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "delete_system_messages",
    title: "Delete system messages",
    description:
      'Delete automatic system messages (by default the "pinned a message" notices) among the latest scan_limit messages of a channel. Messages people wrote are never touched. Messages older than 14 days are deleted one by one.',
    access: "destructive",
    input: {
      channel_id: channelRef,
      types: z
        .array(messageTypeName)
        .default(DEFAULT_SYSTEM_TYPES)
        .describe("System message types to delete, by name (default: ChannelPinnedMessage)."),
      scan_limit: z.number().int().min(1).max(MAX_SCAN).default(200),
      dry_run: z.boolean().default(false).describe("Only report what would be deleted."),
    },
    handler: async ({ channel_id, types, scan_limit, dry_run }) => {
      const channel = await resolve.messageChannel(channel_id);
      const targets = (await scanMessages(channel, scan_limit)).filter(
        (message) => message.system && types.includes(MessageType[message.type] ?? ""),
      );
      if (dry_run) return { dry_run: true, would_delete: targets.length };
      const twoWeeksAgo = Date.now() - 14 * 24 * 3600 * 1000;
      const recent = targets.filter((message) => message.createdTimestamp > twoWeeksAgo);
      let deleted = 0;
      for (let start = 0; start < recent.length; start += 100) {
        deleted += (await channel.bulkDelete(recent.slice(start, start + 100), true)).size;
      }
      for (const message of targets.filter((candidate) => candidate.createdTimestamp <= twoWeeksAgo)) {
        await message.delete();
        deleted++;
      }
      return `Deleted ${deleted} of ${targets.length} matching system messages.`;
    },
  });
