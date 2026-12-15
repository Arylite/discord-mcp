import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { channelRef } from "../../schemas.js";
import { defineTool, ToolError } from "../../tooling.js";

export const listArchivedThreadsTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "list_archived_threads",
    title: "List archived threads",
    description: "List archived threads of a text, announcement or forum channel.",
    access: "read",
    input: {
      channel_id: channelRef,
      type: z.enum(["public", "private"]).default("public").describe("Private requires Manage Threads."),
      limit: z.number().int().min(1).max(100).default(50),
    },
    handler: async ({ channel_id, type, limit }) => {
      const channel = await resolve.channel(channel_id);
      if (!("threads" in channel) || !("fetchArchived" in channel.threads)) {
        throw new ToolError(`Channel ${channel.name} cannot contain threads.`);
      }
      const { threads, hasMore } = await channel.threads.fetchArchived({ type, limit });
      return {
        has_more: hasMore,
        threads: threads.map((thread) => ({ id: thread.id, name: thread.name, locked: thread.locked })),
      };
    },
  });
