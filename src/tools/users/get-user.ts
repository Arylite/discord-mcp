import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const getUserTool = ({ client }: ToolContext) =>
  defineTool({
    name: "get_user",
    title: "Get user",
    description: "Look up any Discord user by id.",
    access: "read",
    untrusted: true,
    input: { user_id: snowflake },
    handler: async ({ user_id }) => {
      const user = await client.users.fetch(user_id, { force: true });
      return {
        id: user.id,
        username: user.username,
        display_name: user.displayName,
        bot: user.bot,
        created_at: user.createdAt.toISOString(),
        avatar_url: user.displayAvatarURL(),
        banner_url: user.bannerURL() ?? null,
        flags: user.flags?.toArray() ?? [],
      };
    },
  });
