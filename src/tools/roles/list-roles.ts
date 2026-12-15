import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { serializeRole } from "../../serializers.js";
import { defineTool } from "../../tooling.js";

export const listRolesTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "list_roles",
    title: "List roles",
    description: "List the roles of a guild, highest position first.",
    access: "read",
    untrusted: true,
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => {
      // The gateway keeps every role in cache, so this needs no API request.
      return [...resolve.guild(guild_id).roles.cache.values()]
        .sort((a, b) => b.position - a.position)
        .map(serializeRole);
    },
  });
