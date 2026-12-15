import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { reasonField, snowflake } from "../../schemas.js";
import { defineTool, ToolError } from "../../tooling.js";

export const editThreadTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "edit_thread",
    title: "Edit thread",
    description:
      "Rename, archive/unarchive, lock/unlock a thread, or pin/unpin a forum post (pinned is for posts in forum channels).",
    access: "write",
    input: {
      thread_id: snowflake,
      name: z.string().min(1).max(100).optional(),
      archived: z.boolean().optional(),
      locked: z.boolean().optional(),
      pinned: z.boolean().optional().describe("Forum posts only: pin it to the top of the forum."),
      reason: reasonField,
    },
    handler: async ({ thread_id, pinned, ...changes }) => {
      const thread = await resolve.channel(thread_id);
      if (!thread.isThread()) throw new ToolError(`Channel ${thread_id} is not a thread.`);
      const edited = await thread.edit(changes);
      if (pinned !== undefined) await (pinned ? edited.pin(changes.reason) : edited.unpin(changes.reason));
      return {
        id: edited.id,
        name: edited.name,
        archived: edited.archived,
        locked: edited.locked,
        pinned: edited.flags.has("Pinned"),
      };
    },
  });
