import { ChannelType } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { reasonField, snowflake } from "../../schemas.js";
import { defineTool, ToolError } from "../../tooling.js";
import { autoArchiveMinutes, resolveForumTags } from "./shared.js";

export const editThreadTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "edit_thread",
    title: "Edit thread",
    description:
      "Rename, archive/unarchive, lock/unlock a thread, change its slowmode or auto-archive time, or for forum posts pin/unpin and set the tags (applied_tags replaces them).",
    access: "write",
    input: {
      thread_id: snowflake,
      name: z.string().min(1).max(100).optional(),
      archived: z.boolean().optional(),
      locked: z.boolean().optional(),
      pinned: z.boolean().optional().describe("Forum posts only: pin it to the top of the forum."),
      applied_tags: z
        .array(z.string().min(1).max(100))
        .max(5)
        .optional()
        .describe("Forum posts: tag names or ids (replaces the current tags)."),
      slowmode_seconds: z.number().int().min(0).max(21600).optional(),
      auto_archive_minutes: autoArchiveMinutes,
      invitable: z.boolean().optional().describe("Private threads only."),
      reason: reasonField,
    },
    handler: async ({ thread_id, pinned, applied_tags, slowmode_seconds, auto_archive_minutes, ...changes }) => {
      const thread = await resolve.channel(thread_id);
      if (!thread.isThread()) throw new ToolError(`Channel ${thread_id} is not a thread.`);
      const parent = thread.parent;
      if (applied_tags && !(parent?.type === ChannelType.GuildForum || parent?.type === ChannelType.GuildMedia)) {
        throw new ToolError("applied_tags only applies to posts of a forum or media channel.");
      }
      const edited = await thread.edit({
        ...changes,
        ...(applied_tags && parent && "availableTags" in parent
          ? { appliedTags: resolveForumTags(parent, applied_tags) }
          : {}),
        rateLimitPerUser: slowmode_seconds,
        autoArchiveDuration: auto_archive_minutes,
      });
      if (pinned !== undefined) await (pinned ? edited.pin(changes.reason) : edited.unpin(changes.reason));
      return {
        id: edited.id,
        name: edited.name,
        archived: edited.archived,
        locked: edited.locked,
        pinned: edited.flags.has("Pinned"),
        applied_tags: edited.appliedTags,
      };
    },
  });
