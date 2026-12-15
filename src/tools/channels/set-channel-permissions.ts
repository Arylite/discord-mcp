import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { channelRef, reasonField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { applyPermissionChanges } from "./permission-changes.js";
import { overwriteInput } from "./shared.js";

export const setChannelPermissionsTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "set_channel_permissions",
    title: "Set permission overwrites",
    description:
      "Set permission overwrites on many channels and categories in ONE call: every listed overwrite (role by id or name, or member_id) is applied to every listed channel. For each target, listed permissions are allowed or denied and the others are left as they are; set reset to remove that target's overwrite. " +
      "Categories: Discord does not apply a category's overwrites to its channels by itself through the API. A channel is 'synced' when its overwrites equal its category's; with apply_to_children=synced (default) the synced channels of a listed category are updated too so they keep following it, channels with their own overwrites are left alone and reported, 'all' forces every channel of the category, 'none' changes only the category. " +
      "Use dry_run to see what would change. Prefer this single call over repeating it per channel or per role.",
    access: "write",
    input: {
      channels: z.array(channelRef).min(1).max(100).describe("Channels and categories to change (ids or names)."),
      overwrites: z
        .array(overwriteInput.extend({ reset: z.boolean().optional().describe("Remove this target's overwrite.") }))
        .min(1)
        .max(50),
      apply_to_children: z.enum(["synced", "all", "none"]).default("synced"),
      dry_run: z.boolean().default(false),
      reason: reasonField,
    },
    handler: async ({ channels, overwrites, apply_to_children, dry_run, reason }) => {
      const targets = await Promise.all(channels.map((ref) => resolve.channel(ref)));
      return applyPermissionChanges(targets, overwrites, { children: apply_to_children, dryRun: dry_run, reason });
    },
  });
