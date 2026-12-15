import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const getThreadMemberTool = ({ client }: ToolContext) =>
  defineTool({
    name: "get_thread_member",
    title: "Get thread member",
    description: "Check whether a user is in a thread, and when they joined.",
    access: "read",
    input: { thread_id: snowflake, user_id: snowflake },
    handler: async ({ thread_id, user_id }) => client.rest.get(Routes.threadMembers(thread_id, user_id)),
  });
