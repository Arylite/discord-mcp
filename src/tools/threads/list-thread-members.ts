import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool, ToolError } from "../../tooling.js";

export const listThreadMembersTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "list_thread_members",
    title: "List thread members",
    description: "List the members of a thread. Requires the Server Members privileged intent.",
    access: "read",
    input: { thread_id: snowflake },
    handler: async ({ thread_id }) => {
      const thread = await resolve.channel(thread_id);
      if (!thread.isThread()) throw new ToolError(`Channel ${thread_id} is not a thread.`);
      return (await thread.members.fetch()).map((member) => ({
        user_id: member.id,
        joined_at: member.joinedAt?.toISOString() ?? null,
      }));
    },
  });
