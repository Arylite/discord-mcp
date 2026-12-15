import type { Guild } from "discord.js";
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

/** Places roles just below `belowPosition`, first role highest, so a batch keeps the order it was given in. */
export async function arrangeRolesBelow(
  guild: Guild,
  roleIds: readonly string[],
  belowPosition: number,
): Promise<void> {
  // Creating roles shifts positions: read them again instead of trusting the cache.
  await guild.roles.fetch();
  const top = belowPosition - 1;
  await guild.roles.setPositions(roleIds.map((role, index) => ({ role, position: top - index })));
  const placed = (await guild.roles.fetch()).filter((role) => roleIds.includes(role.id));
  const wrong = roleIds.filter((id, index) => placed.get(id)?.position !== top - index);
  if (wrong.length > 0) {
    throw new ToolError(`${wrong.length} of ${roleIds.length} roles are not at the requested position after the move.`);
  }
}
