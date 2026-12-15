import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { serializeEmoji } from "./shared.js";

export const listEmojisTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "list_emojis",
    title: "List emojis",
    description: "List the custom emojis of a guild.",
    access: "read",
    input: { guild_id: guildIdField },
    // The gateway keeps every custom emoji in cache, so this needs no API request.
    handler: async ({ guild_id }) => resolve.guild(guild_id).emojis.cache.map(serializeEmoji),
  });
