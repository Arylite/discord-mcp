import type { ToolContext } from "../../context.js";
import { guildIdField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const listActiveThreadsTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "list_active_threads",
    title: "List active threads",
    description:
      "List the non-archived threads of a guild, or only those under one channel (a forum or text channel) with channel_id. Each thread shows its owner, creation time, slowmode and, in forums, its tags.",
    access: "read",
    untrusted: true,
    input: {
      guild_id: guildIdField,
      channel_id: snowflake.optional().describe("Only threads whose parent is this channel."),
    },
    handler: async ({ guild_id, channel_id }) => {
      const { threads } = await resolve.guild(guild_id).channels.fetchActiveThreads();
      return threads
        .filter((thread) => !channel_id || thread.parentId === channel_id)
        .map((thread) => {
          const tags = thread.parent && "availableTags" in thread.parent ? thread.parent.availableTags : [];
          return {
            id: thread.id,
            name: thread.name,
            parent_id: thread.parentId,
            owner_id: thread.ownerId,
            created_at: thread.createdAt?.toISOString() ?? null,
            locked: thread.locked,
            message_count: thread.messageCount,
            slowmode_seconds: thread.rateLimitPerUser,
            tags: thread.appliedTags.map((id) => tags.find((tag) => tag.id === id)?.name ?? id),
          };
        });
    },
  });
