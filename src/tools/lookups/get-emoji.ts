import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { guildIdField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const getEmojiTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "get_emoji",
    title: "Get emoji",
    description: "Get one custom emoji of a guild by id.",
    access: "read",
    input: { guild_id: guildIdField, emoji_id: snowflake },
    handler: async ({ guild_id, emoji_id }) => client.rest.get(Routes.guildEmoji(resolve.guild(guild_id).id, emoji_id)),
  });
