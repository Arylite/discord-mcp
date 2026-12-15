import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { serializeInvite } from "../../serializers.js";
import { defineTool } from "../../tooling.js";

export const listInvitesTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "list_invites",
    title: "List invites",
    description: "List the active invites of a guild.",
    access: "read",
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => {
      const invites = await resolve.guild(guild_id).invites.fetch();
      return invites.map(serializeInvite);
    },
  });
