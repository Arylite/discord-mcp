import type { ToolContext } from "../../context.js";
import { defineTool } from "../../tooling.js";

export const getCacheStatsTool = ({ cache }: ToolContext) =>
  defineTool({
    name: "get_cache_stats",
    title: "Get cache statistics",
    description:
      "Show how the result cache is doing: entries, hits, misses, hit rate and how many times it was cleared. Reads are cached for a short time and cleared automatically after writes and when Discord reports a change.",
    access: "read",
    input: {},
    handler: async () => cache.stats(),
  });
