import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { partiallyApplied } from "../../rollback.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { channelKind } from "./channel-kinds.js";
import { channelDetails, overwriteInput } from "./shared.js";
import { buildStructure, planStructure, rollBackStructure } from "./structure.js";

export const createChannelStructureTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "create_channel_structure",
    title: "Create categories with channels",
    description:
      "Scaffold categories and channels in one call, with per-channel user limits and permission overwrites. A category can be new (name) or existing (category_id). Everything is validated before anything is created (roles named in permissions, Community-only channel kinds); if a creation still fails midway, the channels created so far are deleted again (rollback), unless rollback is false.",
    access: "write",
    input: {
      guild_id: guildIdField,
      categories: z
        .array(
          z.object({
            name: z.string().min(1).max(100).optional().describe("Name of a new category."),
            category_id: snowflake.optional().describe("Put the channels in this existing category instead."),
            permissions: z.array(overwriteInput).max(100).optional().describe("Overwrites of a new category."),
            channels: z
              .array(
                z.object({ name: z.string().min(1).max(100), kind: channelKind.default("text"), ...channelDetails }),
              )
              .max(50),
          }),
        )
        .min(1)
        .max(20),
      dry_run: z.boolean().default(false).describe("Validate and report what would be created, creating nothing."),
      rollback: z.boolean().default(true).describe("Delete what was created if a later step fails."),
      reason: reasonField,
    },
    handler: async ({ guild_id, categories, dry_run, rollback, reason }) => {
      const guild = resolve.guild(guild_id);
      const plan = planStructure(guild, categories);
      if (dry_run) {
        return {
          dry_run: true,
          valid: true,
          new_categories: plan.categories.filter((category) => !category.category_id).map((category) => category.name),
          channels: plan.categories.reduce((sum, category) => sum + category.channels.length, 0),
        };
      }
      const created: string[] = [];
      try {
        return await buildStructure(guild, plan, created, reason);
      } catch (error) {
        if (!rollback) {
          throw partiallyApplied(
            error,
            `${created.length} channels created`,
            "Nothing was rolled back (rollback is false).",
          );
        }
        return rollBackStructure(guild, created, error, reason);
      }
    },
  });
