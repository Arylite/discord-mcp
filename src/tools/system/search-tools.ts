import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { defineTool } from "../../tooling.js";

export const searchToolsTool = ({ catalog }: ToolContext) =>
  defineTool({
    name: "search_tools",
    title: "Search Discord tools",
    description:
      'Find the Discord tools you need by keyword and add them to your tool list. Give a few English words about the task (e.g. "create channel", "ban member", "forum tags", "permissions"); the best matches are loaded and can be called right away. Search again whenever you need something else. If a loaded tool does not show up, tell the user their client needs to refresh the tool list.',
    access: "read",
    input: {
      query: z.string().max(200).default("").describe("Keywords describing what you want to do."),
      names: z
        .array(z.string())
        .max(20)
        .default([])
        .describe("Exact tool names to load (when you already know them, e.g. from the docs)."),
      limit: z.number().int().min(1).max(20).default(8).describe("Maximum number of matches."),
      load: z.boolean().default(true).describe("Add the matches to the tool list (false only to browse)."),
    },
    handler: async ({ query, names, limit, load }) => {
      const matches = catalog.search({ query, names, limit, load });
      const found = new Set(matches.map((match) => match.name));
      const unknown = names.filter((name) => !found.has(name));
      if (matches.length > 0) {
        return {
          matches,
          tools_available: catalog.total,
          ...(unknown.length > 0
            ? { unknown_names: unknown, note: "Not available here (wrong name, or hidden by the server's settings)." }
            : {}),
        };
      }
      return {
        matches: [],
        hint: "Nothing matched. Try other keywords, or pick from these groups:",
        groups: catalog.overview(),
      };
    },
  });
