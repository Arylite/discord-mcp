import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { defineTool, ToolError } from "../../tooling.js";

export const enableToolsetsTool = ({ toolsets }: ToolContext) =>
  defineTool({
    name: "enable_toolsets",
    title: "Enable toolsets",
    description:
      "Make more Discord tools available: give toolset names from list_toolsets, or a preset (core, moderation, community). The new tools appear in the tool list right after this call; if they do not, tell the user their client needs to refresh tools. Nothing on Discord changes.",
    access: "read",
    input: { names: z.array(z.string().min(1)).min(1).max(30) },
    handler: async ({ names }) => {
      try {
        const { already_enabled, added_tools } = toolsets.enable(names.map((name) => name.trim().toLowerCase()));
        return { added_tools, already_enabled };
      } catch (error) {
        throw new ToolError(error instanceof Error ? error.message : String(error));
      }
    },
  });
