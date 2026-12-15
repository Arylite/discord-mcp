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
      "Categories: a channel whose overwrites equal its category's is 'synced', and Discord applies later category changes to synced channels by itself (Permission Syncing in the docs), so editing a category already changes them. Channels with their own overwrites are not reached; the reply lists both groups. Set include_custom_channels to also apply the same overwrites to those, which overrides their own setup. " +
      "The reply lists what was written, what was already as requested and any failure (with what was kept). Use dry_run to see what would change. Prefer this single call over repeating it per channel or per role.",
    access: "write",
    input: {
      channels: z.array(channelRef).min(1).max(100).describe("Channels and categories to change (ids or names)."),
      overwrites: z
        .array(overwriteInput.extend({ reset: z.boolean().optional().describe("Remove this target's overwrite.") }))
        .min(1)
        .max(50),
      include_custom_channels: z
        .boolean()
        .default(false)
        .describe(
          "For categories: also apply to channels that have their own overwrites (they stay unchanged otherwise).",
        ),
      dry_run: z.boolean().default(false),
      reason: reasonField,
    },
    handler: async ({ channels, overwrites, include_custom_channels, dry_run, reason }) => {
      const targets = await Promise.all(channels.map((ref) => resolve.channel(ref)));
      return applyPermissionChanges(targets, overwrites, {
        includeCustom: include_custom_channels,
        dryRun: dry_run,
        reason,
      });
    },
  });
