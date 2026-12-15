import type { ToolContext } from "../../context.js";
import { guildIdField, snowflake } from "../../schemas.js";
import { serializeBan } from "../../serializers.js";
import { defineTool } from "../../tooling.js";

export const getBanTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "get_ban",
    title: "Get ban",
    description: "Check whether a user is banned and why.",
    access: "read",
    untrusted: true,
    input: { guild_id: guildIdField, user_id: snowflake },
    handler: async ({ guild_id, user_id }) => {
      const ban = await resolve
        .guild(guild_id)
        .bans.fetch({ user: user_id, force: true })
        .catch(() => null);
      return ban ? serializeBan(ban) : { user_id, banned: false };
    },
  });
