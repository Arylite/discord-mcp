import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const reorderRolesTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "reorder_roles",
    title: "Reorder roles",
    description: "Set the position of several roles at once. Higher position = higher in the hierarchy.",
    access: "write",
    input: {
      guild_id: guildIdField,
      positions: z
        .array(z.object({ role_id: snowflake, position: z.number().int().min(1) }))
        .min(1)
        .max(250),
    },
    handler: async ({ guild_id, positions }) => {
      await resolve
        .guild(guild_id)
        .roles.setPositions(positions.map((entry) => ({ role: entry.role_id, position: entry.position })));
      return `Reordered ${positions.length} roles.`;
    },
  });
