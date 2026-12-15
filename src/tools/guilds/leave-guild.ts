import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const leaveGuildTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "leave_guild",
    title: "Leave guild",
    description: "Make the bot leave a guild. It can only come back with a new invite.",
    access: "destructive",
    input: { guild_id: snowflake },
    handler: async ({ guild_id }) => {
      const guild = resolve.guild(guild_id);
      await guild.leave();
      return `Left guild ${guild.name}.`;
    },
  });
