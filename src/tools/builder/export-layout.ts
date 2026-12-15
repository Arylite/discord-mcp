import { ChannelType, type Guild } from "discord.js";
import { CHANNEL_KINDS, type ChannelKind } from "../channels/channel-kinds.js";
import type { Layout } from "./layout/index.js";

/** Describes a guild's roles, categories and channels as a layout that import_server can recreate. */
export function exportLayout(guild: Guild): { exported_from: string; layout: Layout } {
  const roleName = (id: string) => (id === guild.id ? "@everyone" : (guild.roles.cache.get(id)?.name ?? null));
  const kindOf = (type: ChannelType): ChannelKind | undefined =>
    (Object.entries(CHANNEL_KINDS) as [ChannelKind, ChannelType][]).find(([, value]) => value === type)?.[0];

  const channels = [...guild.channels.cache.values()].filter((channel) => !channel.isThread());
  const toSpec = (channel: (typeof channels)[number]) => {
    const kind = kindOf(channel.type);
    if (!kind || kind === "category") return undefined;
    const overwrites =
      "permissionOverwrites" in channel
        ? channel.permissionOverwrites.cache
            .filter((overwrite) => overwrite.type === 0 && roleName(overwrite.id) !== null)
            .map((overwrite) => ({
              role: roleName(overwrite.id) as string,
              allow: overwrite.allow.toArray(),
              deny: overwrite.deny.toArray(),
            }))
        : [];
    return {
      name: channel.name,
      kind,
      topic: "topic" in channel && channel.topic ? channel.topic : undefined,
      nsfw: "nsfw" in channel && channel.nsfw ? true : undefined,
      slowmode_seconds:
        "rateLimitPerUser" in channel && channel.rateLimitPerUser ? channel.rateLimitPerUser : undefined,
      bitrate: kind === "voice" && "bitrate" in channel ? channel.bitrate : undefined,
      user_limit: "userLimit" in channel && channel.userLimit ? channel.userLimit : undefined,
      permissions: overwrites.length > 0 ? overwrites : undefined,
      forum:
        kind === "forum" && "availableTags" in channel
          ? {
              tags: channel.availableTags.map((tag) => ({
                name: tag.name,
                moderated: tag.moderated || undefined,
                emoji: tag.emoji?.name ?? undefined,
              })),
            }
          : undefined,
    };
  };
  const sortByPosition = (a: (typeof channels)[number], b: (typeof channels)[number]) => a.rawPosition - b.rawPosition;
  const specs = (list: typeof channels) =>
    list
      .sort(sortByPosition)
      .map(toSpec)
      .filter((spec) => spec !== undefined);

  const loose = specs(channels.filter((channel) => channel.type !== ChannelType.GuildCategory && !channel.parentId));
  const categories = channels
    .filter((channel) => channel.type === ChannelType.GuildCategory)
    .sort(sortByPosition)
    .map((category) => ({
      name: category.name,
      permissions: [...category.permissionOverwrites.cache.values()]
        .filter((overwrite) => overwrite.type === 0 && roleName(overwrite.id) !== null)
        .map((overwrite) => ({
          role: roleName(overwrite.id) as string,
          allow: overwrite.allow.toArray(),
          deny: overwrite.deny.toArray(),
        })),
      channels: specs(channels.filter((channel) => channel.parentId === category.id)),
    }));

  const roles = [...guild.roles.cache.values()]
    .filter((role) => role.id !== guild.id && !role.managed)
    .sort((a, b) => b.position - a.position)
    .map((role) => ({
      name: role.name,
      color: role.color ? role.hexColor : undefined,
      hoist: role.hoist || undefined,
      mentionable: role.mentionable || undefined,
      permissions: role.permissions.toArray(),
    }));

  return {
    exported_from: guild.name,
    layout: { roles, categories: [...(loose.length > 0 ? [{ channels: loose }] : []), ...categories] } as Layout,
  };
}
