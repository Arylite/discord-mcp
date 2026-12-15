import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { serializeMember } from "../../serializers.js";
import { defineTool } from "../../tooling.js";

export const listMembersTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "list_members",
    title: "List members",
    description: "List guild members. Requires the Server Members privileged intent.",
    access: "read",
    untrusted: true,
    input: { guild_id: guildIdField, limit: z.number().int().min(1).max(1000).default(100) },
    handler: async ({ guild_id, limit }) => {
      const members = await resolve.guild(guild_id).members.fetch({ limit });
      return members.map(serializeMember);
    },
  });
