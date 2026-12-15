import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const deleteGuildTool = ({ client }: ToolContext) =>
  defineTool({
    name: "delete_guild",
    title: "Delete guild",
    description:
      "Permanently delete a guild. Only works when the bot is the guild's owner. This cannot be undone. Only works for a guild the bot owns, which is rare now that bots cannot create servers freely.",
    access: "destructive",
    input: { guild_id: snowflake },
    handler: async ({ guild_id }) => {
      await client.rest.delete(Routes.guild(guild_id));
      return `Deleted guild ${guild_id}.`;
    },
  });
