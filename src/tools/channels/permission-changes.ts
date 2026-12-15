import type { Guild, GuildBasedChannel } from "discord.js";
import { ToolError } from "../../tooling.js";
import {
  assertPermissionOverwritable,
  type OverwriteInput,
  type PermissionOverwritable,
  resolveOverwrites,
} from "./shared.js";
import { childrenOf } from "./sync.js";

interface Options {
  /** Also apply to category children that have their own overwrites. */
  readonly includeCustom: boolean;
  readonly dryRun: boolean;
  readonly reason: string | undefined;
}

type Change = OverwriteInput & { reset?: boolean | undefined };

/** Applies every overwrite to every channel. Discord itself carries category changes to synced children. */
export async function applyPermissionChanges(
  requested: readonly GuildBasedChannel[],
  changes: readonly Change[],
  options: Options,
) {
  const guild = requested[0]?.guild;
  if (!guild) throw new ToolError("No channel given.");
  if (requested.some((channel) => channel.guild.id !== guild.id)) {
    throw new ToolError("All channels must belong to the same guild. Nothing was changed.");
  }
  const resolved = resolveOverwrites(guild, changes).map((overwrite, index) => ({
    ...overwrite,
    reset: changes[index]?.reset === true,
  }));

  // Decide the full set of channels first, from the state before any change.
  const plan = new Map<string, { channel: PermissionOverwritable; via?: string }>();
  const categories = [];
  for (const channel of requested) {
    assertPermissionOverwritable(channel);
    plan.set(channel.id, { channel });
  }
  for (const channel of requested) {
    const { synced, custom } = childrenOf(channel);
    if (synced.length + custom.length === 0) continue;
    if (options.includeCustom) {
      for (const child of custom) if (!plan.has(child.id)) plan.set(child.id, { channel: child, via: channel.name });
    }
    categories.push({
      category: channel.name,
      follow_automatically: synced.map((child) => child.name),
      ...(options.includeCustom
        ? { also_applied_to_channels_with_own_overwrites: custom.map((child) => child.name) }
        : { not_changed_because_they_have_own_overwrites: custom.map((child) => child.name) }),
    });
  }

  const summary = {
    dry_run: options.dryRun,
    channels_written: [...plan.values()].map(({ channel, via }) =>
      via ? `${channel.name} (via ${via})` : channel.name,
    ),
    ...(categories.length > 0 ? { categories } : {}),
  };
  if (options.dryRun) return summary;

  for (const { channel } of plan.values()) await applyToChannel(guild, channel, resolved, options.reason);
  return summary;
}

async function applyToChannel(
  guild: Guild,
  channel: PermissionOverwritable,
  overwrites: ReturnType<typeof resolveOverwrites> extends (infer T)[] ? (T & { reset: boolean })[] : never,
  reason: string | undefined,
) {
  for (const overwrite of overwrites) {
    if (overwrite.reset) {
      if (channel.permissionOverwrites.cache.has(overwrite.id))
        await channel.permissionOverwrites.delete(overwrite.id, reason);
      continue;
    }
    const values: Record<string, boolean> = {};
    for (const name of overwrite.allow) values[name] = true;
    for (const name of overwrite.deny) values[name] = false;
    const target = guild.roles.cache.get(overwrite.id) ?? (await guild.members.fetch(overwrite.id));
    await channel.permissionOverwrites.edit(target, values, { reason });
  }
}
