import type { ToolContext } from "../../context.js";
import { reasonField, snowflake } from "../../schemas.js";
import { defineTool, ToolError } from "../../tooling.js";

export const addThreadMemberTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "add_thread_member",
    title: "Add member to thread",
    description: "Add a user to a thread.",
    access: "write",
    input: { thread_id: snowflake, user_id: snowflake, reason: reasonField },
    handler: async ({ thread_id, user_id, reason }) => {
      const thread = await resolve.channel(thread_id);
      if (!thread.isThread()) throw new ToolError(`Channel ${thread_id} is not a thread.`);
      await thread.members.add(user_id, reason);
      return `Added ${user_id} to ${thread.name}.`;
    },
  });
