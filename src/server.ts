import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ToolContext, ToolsetController } from "./context.js";
import type { Tool, ToolRuntime } from "./tooling.js";
import { dynamicToolsetTools } from "./tools/system/index.js";
import {
  PRESETS,
  selectToolsets,
  TOOLS_BLOCKED_BY_ALLOWLIST,
  TOOLSET_NAMES,
  TOOLSET_SUMMARIES,
  TOOLSETS,
  TOOLSETS_BLOCKED_BY_ALLOWLIST,
  type ToolsetName,
} from "./toolsets.js";

export { TOOLSET_NAMES };

/** What a caller of createServer provides; the toolset controller is built here. */
export type ServerContext = Omit<ToolContext, "toolsets">;

export function createServer(base: ServerContext): { server: McpServer; toolNames: string[] } {
  const server = new McpServer({ name: "discord-mcp", version: "1.1.0" });
  const { config } = base;
  const runtime: ToolRuntime = {
    cache: base.cache,
    maxOutputChars: config.maxOutputChars,
    requireConfirm: config.requireConfirm,
    logger: base.logger,
    metrics: base.metrics,
  };
  const toolNames: string[] = [];
  const active = new Set<ToolsetName>();

  const toolsOf = (name: ToolsetName): Tool[] =>
    TOOLSETS[name](context)
      .filter((tool) => !config.readOnly || tool.access === "read")
      .filter((tool) => !(config.allowedGuilds && TOOLS_BLOCKED_BY_ALLOWLIST.has(tool.name)));
  const allowed = (name: ToolsetName) => !(config.allowedGuilds && TOOLSETS_BLOCKED_BY_ALLOWLIST.has(name));

  const load = (name: ToolsetName): string[] => {
    const tools = toolsOf(name);
    for (const tool of tools) tool.register(server, runtime);
    active.add(name);
    toolNames.push(...tools.map((tool) => tool.name));
    return tools.map((tool) => tool.name);
  };

  const toolsets: ToolsetController = {
    list: () =>
      TOOLSET_NAMES.filter(allowed).map((name) => ({
        name,
        enabled: active.has(name),
        tools: toolsOf(name).length,
        summary: TOOLSET_SUMMARIES[name],
      })),
    presets: Object.fromEntries(Object.entries(PRESETS).map(([name, members]) => [name, [...members]])),
    enable: (requested) => {
      const wanted = selectToolsets(requested).filter(allowed);
      const already = wanted.filter((name) => active.has(name));
      const added = wanted.filter((name) => !active.has(name)).flatMap(load);
      return { already_enabled: already, added_tools: added };
    },
  };
  const context: ToolContext = { ...base, toolsets };

  // In dynamic mode start small (core unless toolsets were chosen) and let the model enable more.
  const initial = config.dynamicToolsets
    ? selectToolsets(config.toolsets ?? ["core"])
    : selectToolsets(config.toolsets);
  for (const name of initial.filter(allowed)) load(name);
  if (config.dynamicToolsets) {
    for (const tool of dynamicToolsetTools(context)) {
      tool.register(server, runtime);
      toolNames.push(tool.name);
    }
  }
  return { server, toolNames };
}
