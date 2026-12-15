import type { ToolContext } from "../../context.js";
import { defineTool } from "../../tooling.js";

export const clearCacheTool = ({ cache }: ToolContext) =>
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
  });
