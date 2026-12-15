import type { GuildBasedChannel } from "discord.js";
import { describeError, ToolError } from "../../tooling.js";
import {
  assertPermissionOverwritable,
  type OverwriteInput,
  type PermissionOverwritable,
  resolveOverwrites,
} from "./shared.js";
import { childrenOf } from "./sync.js";
import { type ResolvedChange, writeChannel } from "./write-channel.js";

interface Options {
  /** Also apply to category children that have their own overwrites. */
  readonly includeCustom: boolean;
  readonly dryRun: boolean;
  readonly reason: string | undefined;
}

/** `exact` sets the overwrite to exactly this allow/deny instead of merging with what the channel has. */
export type Change = OverwriteInput & { reset?: boolean | undefined; exact?: boolean | undefined };

/**
 * Applies every overwrite to every channel. Discord itself carries category changes to synced children.
 * `channels_written` lists the targets; `written` and `already_as_requested` say what actually changed.
 */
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
    exact: changes[index]?.exact === true,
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
  const followers = new Set<string>();
  for (const channel of requested) {
    const { synced, custom } = childrenOf(channel);
    for (const child of synced) followers.add(child.id);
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

  // A synced channel listed next to its own category already follows it: writing it too would only race.
  for (const id of followers) if (requested.some((channel) => channel.id === id)) plan.delete(id);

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
      if (outcome.status === "rejected") failed.push(`${name}: ${describeError(outcome.reason, "write")}`);
      else (outcome.value ? written : unchanged).push(name);
    });
  }
  if (failed.length > 0) {
    throw new ToolError(
      `Some channels could not be changed:\n${failed.join("\n")}\n` +
        `Changed and kept: ${written.join(", ") || "none"}.` +
        (unchanged.length > 0 ? ` Already as requested: ${unchanged.join(", ")}.` : ""),
    );
  }
  return { written, ...(unchanged.length > 0 ? { already_as_requested: unchanged } : {}) };
}
