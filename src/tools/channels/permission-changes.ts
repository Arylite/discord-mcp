import {
  ChannelType,
  type GuildBasedChannel,
  type OverwriteType,
  PermissionFlagsBits,
  PermissionsBitField,
} from "discord.js";
import { describeError, ToolError } from "../../tooling.js";
import {
  assertPermissionOverwritable,
  type OverwriteInput,
  type PermissionOverwritable,
  type ResolvedOverwrite,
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
  const ids = resolved.map((overwrite) => overwrite.id);
  if (new Set(ids).size !== ids.length) {
    throw new ToolError("The same role or member appears twice in overwrites. Merge them into one entry.");
  }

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

  return {
    ...summary,
    ...(await writeAll(
      [...plan.values()].map((entry) => entry.channel),
      resolved,
      options.reason,
    )),
  };
}

const PARALLEL_CHANNELS = 5;

/** One edit per channel (all its overwrites at once), a few channels at a time. Reports every outcome. */
async function writeAll(
  channels: PermissionOverwritable[],
  changes: readonly ResolvedChange[],
  reason: string | undefined,
) {
  const written: string[] = [];
  const unchanged: string[] = [];
  const failed: string[] = [];
  for (let start = 0; start < channels.length; start += PARALLEL_CHANNELS) {
    const batch = channels.slice(start, start + PARALLEL_CHANNELS);
    const outcomes = await Promise.allSettled(batch.map((channel) => writeChannel(channel, changes, reason)));
    outcomes.forEach((outcome, index) => {
      const name = batch[index]?.name ?? "?";
      if (outcome.status === "rejected") failed.push(`${name}: ${describeError(outcome.reason, "read")}`);
      else (outcome.value ? written : unchanged).push(name);
    });
  }
  if (failed.length > 0) {
    throw new ToolError(
      `Some channels could not be changed:\n${failed.join("\n")}\nChanged and kept: ${written.join(", ") || "none"}.`,
    );
  }
  return { written, ...(unchanged.length > 0 ? { already_as_requested: unchanged } : {}) };
}

type ResolvedChange = ResolvedOverwrite & { reset: boolean };
interface Overwrite {
  readonly id: string;
  readonly type: OverwriteType;
  readonly allow: bigint;
  readonly deny: bigint;
}

/** Every permission as true (allowed), false (denied) or null (inherited), so an edit sets exactly this state. */
function toValues(entry: Overwrite): Record<string, boolean | null> {
  const values: Record<string, boolean | null> = {};
  for (const name of Object.keys(PermissionFlagsBits)) {
    const bit = PermissionFlagsBits[name as keyof typeof PermissionFlagsBits];
    if (entry.allow & bit) values[name] = true;
    else if (entry.deny & bit) values[name] = false;
    else values[name] = null;
  }
  return values;
}

/** Merges the changes into the channel's current overwrites and sends them in a single edit. */
async function writeChannel(
  channel: PermissionOverwritable,
  changes: readonly ResolvedChange[],
  reason: string | undefined,
) {
  const current = channel.permissionOverwrites.cache.map((overwrite) => ({
    id: overwrite.id,
    type: overwrite.type,
    allow: overwrite.allow.bitfield,
    deny: overwrite.deny.bitfield,
  }));
  const merged = new Map(current.map((overwrite) => [overwrite.id, overwrite]));
  for (const change of changes) {
    if (change.reset) {
      merged.delete(change.id);
      continue;
    }
    const allow = new PermissionsBitField(change.allow).bitfield;
    const deny = new PermissionsBitField(change.deny).bitfield;
    const before = merged.get(change.id);
    merged.set(change.id, {
      id: change.id,
      type: change.type,
      // Same meaning as editing one overwrite: listed permissions move to allow or deny, the others stay.
      allow: ((before?.allow ?? 0n) | allow) & ~deny,
      deny: ((before?.deny ?? 0n) | deny) & ~allow,
    });
  }
  const next = [...merged.values()];
  const differs = (entry: Overwrite) =>
    !current.some((old) => old.id === entry.id && old.allow === entry.allow && old.deny === entry.deny);
  const removed = current.filter((old) => !merged.has(old.id));
  if (!next.some(differs) && removed.length === 0) return false;
  // Discord only carries a category's change to its synced channels when the overwrites are sent one by
  // one (PUT/DELETE on /permissions/{id}); replacing the whole list (PATCH) leaves them behind.
  if (channel.type === ChannelType.GuildCategory) {
    for (const old of removed) await channel.permissionOverwrites.delete(old.id, reason);
    for (const entry of next.filter(differs)) {
      await channel.permissionOverwrites.edit(entry.id, toValues(entry), { reason, type: entry.type });
    }
    return true;
  }
  await channel.edit({ permissionOverwrites: next, reason });
  return true;
}
