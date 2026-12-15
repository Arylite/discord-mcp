import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const leaveThreadTool = ({ client }: ToolContext) =>
  defineTool({
    name: "leave_thread",
    title: "Leave thread",
    description: "Make the bot leave a thread.",
    access: "write",
    input: { thread_id: snowflake },
    handler: async ({ thread_id }) => {
      await client.rest.delete(Routes.threadMembers(thread_id, "@me"));
      return `Left thread ${thread_id}.`;
    },
  });
