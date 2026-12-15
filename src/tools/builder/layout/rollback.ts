import type { Guild } from "discord.js";
import { removeNewestFirst, rolledBack } from "../../../rollback.js";
import type { Created } from "./create.js";

/** Deletes what a failed import created, newest first, and reports how much could be removed. */
export async function rollBack(
  guild: Guild,
  created: Created,
  error: unknown,
  reason: string | undefined,
): Promise<never> {
  const channels = await removeNewestFirst(created.channels, (id) => guild.channels.delete(id, reason));
  const roles = await removeNewestFirst(created.roles, (id) => guild.roles.delete(id, reason));
  throw rolledBack(error, channels + roles, created.channels.length + created.roles.length, "channels and roles");
}
