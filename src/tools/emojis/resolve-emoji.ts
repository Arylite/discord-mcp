import type { Guild } from "discord.js";

const CUSTOM_EMOJI = /^<?a?:?(\w{2,32}):(\d{17,20})>?$/;

export interface ApiEmoji {
  emoji_id?: string;
  emoji_name?: string;
  emoji_animated?: boolean;
}

/**
 * Accepts a unicode emoji, a custom emoji id, `<:name:id>` / `name:id`, or the name of one of the guild's
 * custom emojis, and returns the fields Discord expects.
 */
export function resolveEmoji(guild: Guild, value: string): ApiEmoji {
  const trimmed = value.trim();
  const custom = CUSTOM_EMOJI.exec(trimmed);
  if (custom) return { emoji_id: custom[2], emoji_name: custom[1], emoji_animated: trimmed.startsWith("<a:") };
  if (/^\d{17,20}$/.test(trimmed)) {
    const known = guild.emojis.cache.get(trimmed);
    return { emoji_id: trimmed, emoji_name: known?.name ?? undefined, emoji_animated: known?.animated ?? undefined };
  }
  const named = guild.emojis.cache.find((emoji) => emoji.name === trimmed);
  if (named)
    return { emoji_id: named.id, emoji_name: named.name ?? undefined, emoji_animated: named.animated ?? false };
  return { emoji_name: trimmed };
}
