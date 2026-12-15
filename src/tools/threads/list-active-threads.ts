import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const listActiveThreadsTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "list_active_threads",
    title: "List active threads",
    description: "List all non-archived threads of a guild.",
    access: "read",
    untrusted: true,
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => {
      const { threads } = await resolve.guild(guild_id).channels.fetchActiveThreads();
      return threads.map((thread) => ({
        id: thread.id,
        name: thread.name,
        parent_id: thread.parentId,
        locked: thread.locked,
        message_count: thread.messageCount,
      }));
    },
  });
