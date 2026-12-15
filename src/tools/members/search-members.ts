import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { serializeMember } from "../../serializers.js";
import { defineTool } from "../../tooling.js";

export const searchMembersTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "search_members",
    title: "Search members",
    description: "Find members whose username or nickname starts with a query.",
    access: "read",
    untrusted: true,
    input: {
      guild_id: guildIdField,
      query: z.string().min(1).max(100),
      limit: z.number().int().min(1).max(100).default(10),
    },
    handler: async ({ guild_id, query, limit }) => {
      const members = await resolve.guild(guild_id).members.search({ query, limit });
      return members.map(serializeMember);
    },
  });
