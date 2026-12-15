import type { Role } from "discord.js";
import type { Resolvers } from "../../resolvers.js";
import { describeError } from "../../tooling.js";

const PARALLEL = 5;

export interface BulkRoleResult {
  readonly dry_run: boolean;
  readonly changed: string[];
  readonly already: string[];
  readonly failed: { user_id: string; error: string }[];
}

/** Gives or takes a role from many members, a few at a time, reporting every member instead of stopping at the first error. */
export async function changeRoleForMembers(
  resolve: Resolvers,
  guildId: string | undefined,
  role: Role,
  userIds: readonly string[],
  mode: "add" | "remove",
  options: { dryRun: boolean; reason: string | undefined },
): Promise<BulkRoleResult> {
  const result: BulkRoleResult = { dry_run: options.dryRun, changed: [], already: [], failed: [] };
  const unique = [...new Set(userIds)];
  for (let start = 0; start < unique.length; start += PARALLEL) {
    await Promise.all(
      unique.slice(start, start + PARALLEL).map(async (userId) => {
        try {
          const member = await resolve.member(userId, guildId);
          const has = member.roles.cache.has(role.id);
          if (has === (mode === "add")) result.already.push(userId);
          else {
            if (!options.dryRun)
              await (mode === "add"
                ? member.roles.add(role, options.reason)
                : member.roles.remove(role, options.reason));
            result.changed.push(userId);
          }
        } catch (error) {
          result.failed.push({ user_id: userId, error: describeError(error, "write").split("\n")[0] ?? "failed" });
        }
      }),
    );
  }
  return result;
}
