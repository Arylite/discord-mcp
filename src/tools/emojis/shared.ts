import { type GuildEmoji, type Sticker, StickerFormatType } from "discord.js";

export function serializeEmoji(emoji: GuildEmoji) {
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

export function serializeSticker(sticker: Sticker) {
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
