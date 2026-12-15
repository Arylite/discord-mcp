import { type GuildEmoji, type Sticker, StickerFormatType } from "discord.js";
import { z } from "zod";
import type { ToolFactory } from "../context.js";
import { guildIdField, reasonField, snowflake } from "../schemas.js";
import { defineTool } from "../tooling.js";

function serializeEmoji(emoji: GuildEmoji) {
  return {
    id: emoji.id,
    name: emoji.name,
    animated: emoji.animated,
    available: emoji.available,
    url: emoji.imageURL(),
    usage: `<${emoji.animated ? "a" : ""}:${emoji.name}:${emoji.id}>`,
    role_ids: [...emoji.roles.cache.keys()],
  };
}

function serializeSticker(sticker: Sticker) {
  return {
    id: sticker.id,
    name: sticker.name,
    description: sticker.description,
    tags: sticker.tags,
    format: StickerFormatType[sticker.format],
    available: sticker.available,
    url: sticker.url,
  };
}

export const emojiTools: ToolFactory = ({ resolve }) => [
  defineTool({
    name: "list_emojis",
    title: "List emojis",
    description: "List the custom emojis of a guild.",
    access: "read",
    input: { guild_id: guildIdField },
    // The gateway keeps every custom emoji in cache, so this needs no API request.
    handler: async ({ guild_id }) => resolve.guild(guild_id).emojis.cache.map(serializeEmoji),
  }),

  defineTool({
    name: "create_emoji",
    title: "Create emoji",
    description: "Create a custom emoji from an image URL (PNG, JPG or GIF, max 256 KB).",
    access: "write",
    input: {
      guild_id: guildIdField,
      name: z.string().min(2).max(32).regex(/^\w+$/, "letters, digits and underscores only"),
      image_url: z.url(),
      role_ids: z.array(snowflake).optional().describe("Restrict usage to these roles."),
      reason: reasonField,
    },
    handler: async ({ guild_id, name, image_url, role_ids, reason }) =>
      serializeEmoji(
        await resolve.guild(guild_id).emojis.create({ attachment: image_url, name, roles: role_ids, reason }),
      ),
  }),

  defineTool({
    name: "edit_emoji",
    title: "Edit emoji",
    description: "Rename a custom emoji or change the roles allowed to use it.",
    access: "write",
    input: {
      guild_id: guildIdField,
      emoji_id: snowflake,
      name: z.string().min(2).max(32).optional(),
      role_ids: z.array(snowflake).optional(),
      reason: reasonField,
    },
    handler: async ({ guild_id, emoji_id, name, role_ids, reason }) => {
      const emoji = await resolve.guild(guild_id).emojis.fetch(emoji_id);
      return serializeEmoji(await emoji.edit({ name, roles: role_ids, reason }));
    },
  }),

  defineTool({
    name: "delete_emoji",
    title: "Delete emoji",
    description: "Permanently delete a custom emoji.",
    access: "destructive",
    input: { guild_id: guildIdField, emoji_id: snowflake, reason: reasonField },
    handler: async ({ guild_id, emoji_id, reason }) => {
      await resolve.guild(guild_id).emojis.delete(emoji_id, reason);
      return `Deleted emoji ${emoji_id}.`;
    },
  }),

  defineTool({
    name: "list_stickers",
    title: "List stickers",
    description: "List the custom stickers of a guild.",
    access: "read",
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => (await resolve.guild(guild_id).stickers.fetch()).map(serializeSticker),
  }),

  defineTool({
    name: "create_sticker",
    title: "Create sticker",
    description: "Create a custom sticker from an image URL (PNG, APNG or Lottie JSON, max 512 KB).",
    access: "write",
    input: {
      guild_id: guildIdField,
      name: z.string().min(2).max(30),
      image_url: z.url(),
      tags: z.string().min(2).max(200).describe("Autocomplete tag, usually the name of a related emoji."),
      description: z.string().max(100).optional(),
      reason: reasonField,
    },
    handler: async ({ guild_id, name, image_url, tags, description, reason }) =>
      serializeSticker(
        await resolve.guild(guild_id).stickers.create({ file: image_url, name, tags, description, reason }),
      ),
  }),

  defineTool({
    name: "delete_sticker",
    title: "Delete sticker",
    description: "Permanently delete a custom sticker.",
    access: "destructive",
    input: { guild_id: guildIdField, sticker_id: snowflake, reason: reasonField },
    handler: async ({ guild_id, sticker_id, reason }) => {
      await resolve.guild(guild_id).stickers.delete(sticker_id, reason);
      return `Deleted sticker ${sticker_id}.`;
    },
  }),
];
