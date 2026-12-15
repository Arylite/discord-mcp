import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool, ToolError } from "../../tooling.js";

export const joinThreadTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "join_thread",
    title: "Join thread",
    description: "Make the bot join a thread so it receives its events and can post in it.",
    access: "write",
    input: { thread_id: snowflake },
    handler: async ({ thread_id }) => {
      const thread = await resolve.channel(thread_id);
      if (!thread.isThread()) throw new ToolError(`Channel ${thread_id} is not a thread.`);
      await thread.join();
      return `Joined thread ${thread.name}.`;
    },
  });
