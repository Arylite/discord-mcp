import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { type CatalogEntry, rankTools } from "./catalog.js";
import type { CatalogHit, ToolCatalog, ToolContext } from "./context.js";
import type { Tool, ToolRuntime } from "./tooling.js";
import { catalogTools } from "./tools/system/index.js";
import {
  selectToolsets,
  TOOLS_BLOCKED_BY_ALLOWLIST,
  TOOLSET_NAMES,
  TOOLSET_SUMMARIES,
  TOOLSETS,
  TOOLSETS_BLOCKED_BY_ALLOWLIST,
} from "./toolsets.js";

export { TOOLSET_NAMES };

/** What a caller of createServer provides; the tool catalog is built here. */
export type ServerContext = Omit<ToolContext, "catalog">;

export interface ServerOptions {
  /**
   * Expose only `search_tools` at first and add tools as they are found (what the real server does).
   * Without it every tool is registered immediately, which is what the docs and coverage scripts need.
   */
  readonly lazy?: boolean;
}

const INSTRUCTIONS =
  "Discord tools are loaded on demand to keep the tool list short. Only search_tools is listed at first. " +
  'Call it with a few English keywords for what you want to do (for example "create channel", "ban member", ' +
  '"forum tags", "permissions"): the best matches are added to your tool list and can be called right away. ' +
  "Search again whenever you need something else. Prefer one search with several keywords over many searches.";

export function createServer(
  base: ServerContext,
  options: ServerOptions = {},
): { server: McpServer; toolNames: string[] } {
  const lazy = options.lazy === true;
  const server = new McpServer(
    { name: "discord-mcp", version: "1.3.0" },
    lazy ? { instructions: INSTRUCTIONS, debouncedNotificationMethods: ["notifications/tools/list_changed"] } : {},
  );
  const { config } = base;
  const runtime: ToolRuntime = {
    cache: base.cache,
    maxOutputChars: config.maxOutputChars,
    requireConfirm: config.requireConfirm,
    logger: base.logger,
    metrics: base.metrics,
  };
  const toolNames: string[] = [];
  const loaded = new Set<string>();

  const load = (tool: Tool): boolean => {
    if (loaded.has(tool.name)) return false;
    tool.register(server, runtime);
    loaded.add(tool.name);
    toolNames.push(tool.name);
    return true;
  };

  let entries: CatalogEntry[] = [];
  const catalog: ToolCatalog = {
    get total() {
      return entries.length;
    },
    overview: () =>
      TOOLSET_NAMES.map((name) => ({
        name,
        tools: entries.filter((entry) => entry.toolset === name).length,
        summary: TOOLSET_SUMMARIES[name],
      })).filter((toolset) => toolset.tools > 0),
    search: ({ query, names, limit, load: shouldLoad }) => {
      const byName = entries.filter((entry) => names.includes(entry.tool.name));
      const ranked = rankTools(entries, query, limit);
      const picked = [...new Map([...byName, ...ranked].map((entry) => [entry.tool.name, entry])).values()];
      return picked.map(({ tool, toolset }): CatalogHit => {
        const newlyLoaded = shouldLoad && load(tool);
        return {
          name: tool.name,
          toolset,
          access: tool.access,
          description: firstSentence(tool.description),
          arguments: tool.args,
          newly_loaded: newlyLoaded,
        };
      });
    },
  };
  const context: ToolContext = { ...base, catalog };

  entries = selectToolsets(config.toolsets)
    .filter((name) => !(config.allowedGuilds && TOOLSETS_BLOCKED_BY_ALLOWLIST.has(name)))
    .flatMap((name) =>
      TOOLSETS[name](context)
        .filter((tool) => !config.readOnly || tool.access === "read")
        .filter((tool) => !(config.allowedGuilds && TOOLS_BLOCKED_BY_ALLOWLIST.has(tool.name)))
        .map((tool) => ({ tool, toolset: name, summary: TOOLSET_SUMMARIES[name] })),
    );

  if (lazy) {
    for (const tool of catalogTools(context)) load(tool);
  } else {
    for (const { tool } of entries) load(tool);
  }
  return { server, toolNames };
}

function firstSentence(text: string): string {
  // A sentence ends at ". " before a capital letter, not inside "e.g." or "i.e.".
  const end = /(?<!\b(?:e\.g|i\.e))\.\s+(?=[A-Z])/.exec(text);
  const sentence = end ? text.slice(0, end.index + 1) : text;
  return sentence.length > 220 ? `${sentence.slice(0, 217)}...` : sentence;
}
