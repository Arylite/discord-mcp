import type { ToolContext } from "../../context.js";
import { defineTool } from "../../tooling.js";

export const listToolsetsTool = ({ toolsets }: ToolContext) =>
  defineTool({
    name: "list_toolsets",
    title: "List toolsets",
    description:
      "List the groups of Discord tools: which are enabled, how many tools each holds and what it is for. Only some are enabled at first to keep the tool list short; use enable_toolsets for the ones you need.",
    access: "read",
    input: {},
    handler: async () => ({ toolsets: toolsets.list(), presets: toolsets.presets }),
  });
