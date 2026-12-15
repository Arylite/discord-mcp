import { describeError, ToolError } from "./tooling.js";

/** Deletes items newest first and returns how many could be removed (failures are not retried). */
export async function removeNewestFirst<T>(
  items: readonly T[],
  remove: (item: T) => Promise<unknown>,
): Promise<number> {
  let removed = 0;
  for (const item of [...items].reverse()) {
    removed += await remove(item).then(
      () => 1,
      () => 0,
    );
  }
  return removed;
}

/** The error a batch tool throws after undoing its work: Discord's own details, then what was undone. */
export function rolledBack(error: unknown, removed: number, total: number, what: string): ToolError {
  return new ToolError(
    `Creation failed: ${describeError(error, "write")}\nRolled back: removed ${removed} of ${total} ${what} created before the failure.`,
  );
}

/** The error a tool throws when a later step failed after an earlier one already changed Discord. */
export function partiallyApplied(error: unknown, applied: string, next: string): ToolError {
  return new ToolError(`${describeError(error, "write")}\nAlready applied and kept: ${applied}. ${next}`);
}
