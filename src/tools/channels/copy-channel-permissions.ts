import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { channelRef, reasonField } from "../../schemas.js";
import { defineTool, ToolError } from "../../tooling.js";
import { copyPermissions } from "./copy-permissions.js";

export const copyChannelPermissionsTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "copy_channel_permissions",
    title: "Copy permission overwrites",
    description:
      "Copy the permission overwrites of one channel or category onto other channels (up to 100). mode=replace (default) makes each target end up with exactly the source's overwrites, which is also how to put a channel back in sync with its category (use the category as source); mode=merge sets the source's overwrites and keeps the target's other ones. The reply lists what changed, what was already identical and any failure. Use dry_run first.",
    access: "write",
    input: {
      source: channelRef.describe("Channel or category to copy from (id or name)."),
      targets: z.array(channelRef).min(1).max(100).describe("Channels or categories to change."),
      mode: z.enum(["replace", "merge"]).default("replace"),
      dry_run: z.boolean().default(false),
      reason: reasonField,
    },
    handler: async ({ source, targets, mode, dry_run, reason }) => {
      const from = await resolve.channel(source);
      const to = await Promise.all(targets.map((ref) => resolve.channel(ref)));
      if (to.some((channel) => channel.id === from.id)) throw new ToolError("The source cannot also be a target.");
      return copyPermissions(from, to, { mode, dryRun: dry_run, reason });
    },
  });
