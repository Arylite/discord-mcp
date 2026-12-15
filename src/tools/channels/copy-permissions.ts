import type { GuildBasedChannel } from "discord.js";
import { PermissionsBitField } from "discord.js";
import { applyPermissionChanges, type Change } from "./permission-changes.js";
import { assertPermissionOverwritable, type PermissionOverwritable } from "./shared.js";

/**
 * Makes `targets` carry the overwrites of `source`.
 * replace: each target ends with exactly the source's overwrites (its own others are removed).
 * merge: the source's overwrites are set exactly, and the target's other overwrites stay.
 */
export function copyPermissions(
  source: GuildBasedChannel,
  targets: readonly GuildBasedChannel[],
  options: { mode: "replace" | "merge"; dryRun: boolean; reason: string | undefined },
) {
  assertPermissionOverwritable(source);
  const sourceIds = new Set(source.permissionOverwrites.cache.keys());
  const changes: Change[] = source.permissionOverwrites.cache.map((overwrite): Change => {
    const base = {
      allow: new PermissionsBitField(overwrite.allow.bitfield).toArray(),
      deny: new PermissionsBitField(overwrite.deny.bitfield).toArray(),
      exact: true,
    };
    return overwrite.type === 0 ? { role: overwrite.id, ...base } : { member_id: overwrite.id, ...base };
  });
  if (options.mode === "replace") {
    const extras = new Map<string, Change>();
    for (const target of targets) {
      assertPermissionOverwritable(target);
      for (const overwrite of (target as PermissionOverwritable).permissionOverwrites.cache.values()) {
        if (sourceIds.has(overwrite.id) || extras.has(overwrite.id)) continue;
        extras.set(
          overwrite.id,
          overwrite.type === 0 ? { role: overwrite.id, reset: true } : { member_id: overwrite.id, reset: true },
        );
      }
    }
    changes.push(...extras.values());
  }
  return applyPermissionChanges(targets, changes, {
    includeCustom: false,
    dryRun: options.dryRun,
    reason: options.reason,
  });
}
