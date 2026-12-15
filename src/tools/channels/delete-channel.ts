import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { channelRef, reasonField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { findReferences } from "./references.js";

export const deleteChannelTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "delete_channel",
    title: "Delete channel",
    description:
      "Permanently delete a channel (or category). This cannot be undone. The reply lists what the deletion affects: channels inside a category (they stay, without a category), and the server settings that pointed to it (rules, updates, system, AFK, safety alerts channels), which Discord clears. With dry_run it only reports this.",
    access: "destructive",
    input: {
      channel_id: channelRef,
      dry_run: z.boolean().default(false).describe("Only report what would be affected."),
      reason: reasonField,
    },
    handler: async ({ channel_id, dry_run, reason }) => {
      const channel = await resolve.channel(channel_id);
      const affected = await findReferences(channel);
      if (dry_run) return { dry_run: true, channel: channel.name, ...affected };
      await channel.delete(reason);
      return { deleted: channel.name, id: channel.id, ...affected };
    },
  });
