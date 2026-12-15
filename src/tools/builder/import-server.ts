import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { freeObject, guildIdField, reasonField } from "../../schemas.js";
import { defineTool, ToolError } from "../../tooling.js";
import { applyLayout, layoutSchema } from "./layout/index.js";

export const importServerTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "import_server",
    title: "Import server layout",
    description:
      "Create the roles, categories and channels of a layout (as produced by export_server, or written by you): { roles?: [{name, color?, hoist?, mentionable?, permissions?}], categories: [{name?, permissions?, channels: [{name, kind, topic?, nsfw?, slowmode_seconds?, bitrate?, user_limit?, permissions?: [{role, allow?, deny?}], forum?}]}] }. Everything is validated first; if a step fails the items created so far are deleted again. Roles that already exist by name are reused. Community-only channel kinds fail unless downgrade_unavailable_kinds is true. Use dry_run to see the plan.",
    access: "write",
    input: {
      guild_id: guildIdField,
      layout: freeObject.describe("The layout object described above."),
      dry_run: z.boolean().default(false),
      downgrade_unavailable_kinds: z
        .boolean()
        .default(false)
        .describe("Replace announcement/forum by text and stage by voice when the guild lacks Community."),
      rollback: z.boolean().default(true),
      reason: reasonField,
    },
    handler: async ({ guild_id, layout, dry_run, downgrade_unavailable_kinds, rollback, reason }) => {
      const parsed = layoutSchema.safeParse(layout);
      if (!parsed.success) {
        const problems = parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
        throw new ToolError(`The layout is not valid: ${problems}. Nothing was created.`);
      }
      return applyLayout(resolve.guild(guild_id), parsed.data, {
        dryRun: dry_run,
        downgradeKinds: downgrade_unavailable_kinds,
        rollback,
        reason,
      });
    },
  });
