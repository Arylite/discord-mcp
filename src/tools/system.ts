import type { ToolFactory } from "../context.js";
import { defineTool } from "../tooling.js";

/** Tools about the MCP server itself rather than Discord. */
export const systemTools: ToolFactory = ({ cache, metrics }) => [
  defineTool({
    name: "get_cache_stats",
    title: "Get cache statistics",
    description:
      "Show how the result cache is doing: entries, hits, misses, hit rate and how many times it was cleared. Reads are cached for a short time and cleared automatically after writes and when Discord reports a change.",
    access: "read",
    input: {},
    handler: async () => cache.stats(),
  }),

  defineTool({
    name: "get_server_stats",
    title: "Get server statistics",
    description:
      "Show how this MCP server has been used since it started: uptime, calls, errors and average and maximum duration per tool, plus cache statistics.",
    access: "read",
    input: {},
    handler: async () => ({ ...metrics.snapshot(), cache: cache.stats() }),
  }),

  defineTool({
    name: "clear_cache",
    title: "Clear cache",
    description:
      "Drop every cached result so the next reads fetch fresh data from Discord. Changes nothing on Discord.",
    access: "read",
    input: {},
    handler: async () => {
      cache.clear();
      return "Cache cleared.";
    },
  }),
];
