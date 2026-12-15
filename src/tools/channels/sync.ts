import { ChannelType, type GuildBasedChannel } from "discord.js";
import { assertPermissionOverwritable, type PermissionOverwritable } from "./shared.js";

/** A channel's overwrites as comparable strings (target, type, allowed bits, denied bits). */
function signature(channel: PermissionOverwritable): string[] {
  return channel.permissionOverwrites.cache
    .map((overwrite) => `${overwrite.id}:${overwrite.type}:${overwrite.allow.bitfield}:${overwrite.deny.bitfield}`)
    .sort();
}

/** Discord calls a channel "synced" when its overwrites are identical to those of its category. */
export function isSyncedWith(category: PermissionOverwritable, channel: PermissionOverwritable): boolean {
  const wanted = signature(category);
  const actual = signature(channel);
  return wanted.length === actual.length && wanted.every((entry, index) => entry === actual[index]);
}

export interface CategoryChildren {
  /** Children whose overwrites equal the category's: Discord applies category changes to them. */
  readonly synced: PermissionOverwritable[];
  /** Children with their own overwrites: a change on the category does not reach them. */
  readonly custom: PermissionOverwritable[];
}

export function childrenOf(category: GuildBasedChannel): CategoryChildren {
  const result: CategoryChildren = { synced: [], custom: [] };
  if (category.type !== ChannelType.GuildCategory) return result;
  assertPermissionOverwritable(category);
  for (const child of category.guild.channels.cache.values()) {
    if (child.parentId !== category.id || child.isThread()) continue;
    assertPermissionOverwritable(child);
    (isSyncedWith(category, child) ? result.synced : result.custom).push(child);
  }
  return result;
}
