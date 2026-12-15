import type { Guild } from "discord.js";
import { ToolError } from "../../../tooling.js";
import type { Created } from "./create.js";

/** Deletes what a failed import created, newest first, and reports how much could be removed. */
export async function rollBack(
  guild: Guild,
  created: Created,
  error: unknown,
  reason: string | undefined,
): Promise<never> {
  const message = error instanceof Error ? error.message : String(error);
  const succeeded = () => 1;
  const failed = () => 0;
  let removed = 0;
  for (const id of [...created.channels].reverse())
    removed += await guild.channels.delete(id, reason).then(succeeded, failed);
  for (const id of [...created.roles].reverse())
    removed += await guild.roles.delete(id, reason).then(succeeded, failed);
  throw new ToolError(
    `Creation failed: ${message}. Rolled back ${removed} of ${created.channels.length + created.roles.length} created items.`,
  );
}
