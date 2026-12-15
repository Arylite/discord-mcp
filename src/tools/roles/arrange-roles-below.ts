import type { Guild, Role } from "discord.js";
import { ToolError } from "../../tooling.js";

/** Fails before anything is created when `count` roles cannot fit below `belowPosition`. */
export function assertRoomBelow(count: number, belowPosition: number, anchor: string): void {
  if (belowPosition - 1 < count) {
    throw new ToolError(
      `Not enough room below ${anchor} (position ${belowPosition}) for ${count} roles. ` +
        "Move that role higher in Server Settings > Roles, or choose a higher role. Nothing was created.",
    );
  }
}

/** The bot's highest role as Discord has it now: positions in the cache go stale as soon as roles are created. */
export async function botHighestRole(guild: Guild): Promise<Role | undefined> {
  await guild.roles.fetch();
  const me = guild.members.me ?? (await guild.members.fetchMe().catch(() => undefined));
  return me?.roles.highest;
}

/** Places roles just below the role `belowRoleId`, first role highest, so a batch keeps the order it was given in. */
export async function arrangeRolesBelow(guild: Guild, roleIds: readonly string[], belowRoleId: string): Promise<void> {
  // Creating roles shifts positions, so the anchor's position is read again instead of trusted.
  const below = (await guild.roles.fetch()).get(belowRoleId);
  if (!below) throw new ToolError("The role the new roles should be placed under no longer exists.");
  const top = below.position - 1;
  await guild.roles.setPositions(roleIds.map((role, index) => ({ role, position: top - index })));
  const placed = (await guild.roles.fetch()).filter((role) => roleIds.includes(role.id));
  const wrong = roleIds.filter((id, index) => placed.get(id)?.position !== top - index);
  if (wrong.length > 0) {
    throw new ToolError(`${wrong.length} of ${roleIds.length} roles are not at the requested position after the move.`);
  }
}
