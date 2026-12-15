import type { ToolContext } from "../../context.js";
import { reasonField, snowflake } from "../../schemas.js";
import { defineTool, ToolError } from "../../tooling.js";

export const removeThreadMemberTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "remove_thread_member",
    title: "Remove member from thread",
    description: "Remove a user from a thread.",
    access: "write",
    input: { thread_id: snowflake, user_id: snowflake, reason: reasonField },
    handler: async ({ thread_id, user_id, reason }) => {
      const thread = await resolve.channel(thread_id);
      if (!thread.isThread()) throw new ToolError(`Channel ${thread_id} is not a thread.`);
      await thread.members.remove(user_id, reason);
      return `Removed ${user_id} from ${thread.name}.`;
    },
  });
