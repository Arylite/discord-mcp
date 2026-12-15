import type { Guild } from "discord.js";
import { partiallyApplied } from "../../../rollback.js";
import { type Created, createChannels, createRoles } from "./create.js";
import { planLayout } from "./plan.js";
import { rollBack } from "./rollback.js";
import type { ApplyOptions, ApplyResult, Layout } from "./schema.js";

/** Validates a layout against the guild, then creates it. Nothing is created if validation fails. */
export async function applyLayout(guild: Guild, layout: Layout, options: ApplyOptions): Promise<ApplyResult> {
  await guild.roles.fetch(); // positions in the cache may be stale; the room check below depends on them
  const plan = planLayout(guild, layout, options);
  const summary: ApplyResult = {
    dry_run: options.dryRun,
    roles_to_create: plan.newRoles.map((role) => role.name),
    roles_reused: plan.reusedRoles,
    categories: plan.categories.filter((category) => category.name).length,
    channels: plan.categories.reduce((sum, category) => sum + category.channels.length, 0),
    downgraded: plan.downgraded,
  };
  if (options.dryRun) return summary;

  const created: Created = { roles: [], channels: [] };
  try {
    const roleIds = await createRoles(guild, plan.newRoles, plan.existingRoles, created, options.reason);
    await createChannels(guild, plan.categories, roleIds, created, options.reason);
  } catch (error) {
    if (!options.rollback) {
      throw partiallyApplied(
        error,
        `${created.channels.length} channels and ${created.roles.length} roles created`,
        "Nothing was rolled back (rollback is false).",
      );
    }
    return rollBack(guild, created, error, options.reason);
  }
  return summary;
}
