import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { channelRef, snowflake } from "../../schemas.js";
import { serializeMessage } from "../../serializers.js";
import { defineTool } from "../../tooling.js";
import { MAX_SCAN, scanMessages } from "./shared.js";

export const searchMessagesTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "search_messages",
    title: "Search messages",
    description:
      "Search a channel's recent history by text, author or attachments. Bots have no server-side search, so this scans the latest scan_limit messages and filters them.",
    access: "read",
    untrusted: true,
    input: {
      channel_id: channelRef,
      query: z.string().min(1).optional().describe("Case-insensitive text the message must contain."),
      author_id: snowflake.optional(),
      has_attachments: z.boolean().optional(),
      has_embeds: z.boolean().optional(),
      pinned: z.boolean().optional(),
      scan_limit: z.number().int().min(1).max(MAX_SCAN).default(200),
      max_results: z.number().int().min(1).max(100).default(25),
    },
    handler: async ({ channel_id, query, author_id, has_attachments, has_embeds, pinned, scan_limit, max_results }) => {
      const channel = await resolve.messageChannel(channel_id);
      const needle = query?.toLowerCase();
      const matches = (await scanMessages(channel, scan_limit)).filter(
        (message) =>
          (!needle || message.content.toLowerCase().includes(needle)) &&
          (!author_id || message.author.id === author_id) &&
          (has_attachments === undefined || message.attachments.size > 0 === has_attachments) &&
          (has_embeds === undefined || message.embeds.length > 0 === has_embeds) &&
          (pinned === undefined || message.pinned === pinned),
      );
      return matches.slice(0, max_results).map(serializeMessage);
    },
  });
