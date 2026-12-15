import { ChannelType, type OverwriteType, PermissionFlagsBits, PermissionsBitField } from "discord.js";
import { describeError, ToolError } from "../../tooling.js";
import type { PermissionOverwritable, ResolvedOverwrite } from "./shared.js";

export type ResolvedChange = ResolvedOverwrite & { reset: boolean; exact?: boolean };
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
export async function writeChannel(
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
      allow: change.exact ? allow : ((before?.allow ?? 0n) | allow) & ~deny,
      deny: change.exact ? deny : ((before?.deny ?? 0n) | deny) & ~allow,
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
    const steps = [
      ...removed.map((old) => () => channel.permissionOverwrites.delete(old.id, reason)),
      ...next
        .filter(differs)
        .map(
          (entry) => () => channel.permissionOverwrites.edit(entry.id, toValues(entry), { reason, type: entry.type }),
        ),
    ];
    for (const [done, step] of steps.entries()) {
      try {
        await step();
      } catch (error) {
        if (done === 0) throw error;
        throw new ToolError(
          `${describeError(error, "write")} Partly applied: ${done} of ${steps.length} changes were already made on this ` +
            "category, and its synced channels follow them. Read list_channel_permissions, then repeat the call.",
        );
      }
    }
    return true;
  }
  await channel.edit({ permissionOverwrites: next, reason });
  return true;
}
