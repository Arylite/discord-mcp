import type { Guild } from "discord.js";
import { ToolError } from "../../tooling.js";

/** Places roles just below `belowPosition`, first role highest, so a batch keeps the order it was given in. */
export async function arrangeRolesBelow(
  guild: Guild,
  roleIds: readonly string[],
  belowPosition: number,
): Promise<void> {
  const top = belowPosition - 1;
  if (top < roleIds.length) {
    throw new ToolError(
      `Not enough room below position ${belowPosition} for ${roleIds.length} roles. Move the bot's role higher.`,
    );
  }
  await guild.roles.setPositions(roleIds.map((role, index) => ({ role, position: top - index })));
}
