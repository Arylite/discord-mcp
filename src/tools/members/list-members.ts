import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { fetchAllMembers } from "../../members.js";
import { guildIdField, roleRef, snowflake } from "../../schemas.js";
import { serializeMember } from "../../serializers.js";
import { defineTool } from "../../tooling.js";

export const listMembersTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "list_members",
    title: "List members",
    description:
      "List guild members, in id order. Filters: bots (only/exclude), without_roles, role, joined_after, joined_before; sort=newest puts the latest joins first (useful during a raid). With no filter it pages by id: pass after (the id of the last member you got). Each member shows when the account was created and when they joined. Requires the Server Members privileged intent.",
    access: "read",
    untrusted: true,
    input: {
      guild_id: guildIdField,
      limit: z.number().int().min(1).max(1000).default(100),
      after: snowflake.optional().describe("Return members with a larger user id than this (paging, id order)."),
      bots: z.enum(["only", "exclude"]).optional(),
      without_roles: z.boolean().optional().describe("Only members who have no role besides @everyone."),
      role: roleRef.optional().describe("Only members who hold this role."),
      joined_after: z.iso.datetime().optional(),
      joined_before: z.iso.datetime().optional(),
      sort: z.enum(["id", "newest", "oldest"]).default("id"),
    },
    handler: async ({ guild_id, limit, after, bots, without_roles, role, joined_after, joined_before, sort }) => {
      const guild = resolve.guild(guild_id);
      const filtered = bots || without_roles || role || joined_after || joined_before || sort !== "id";
      if (!filtered) {
        const page = await guild.members.list({ limit, ...(after ? { after } : {}), cache: true });
        return page.map(serializeMember);
      }
      const roleId = role ? (await resolve.role(role, guild_id)).id : undefined;
      const from = joined_after ? Date.parse(joined_after) : undefined;
      const to = joined_before ? Date.parse(joined_before) : undefined;
      const members = [...(await fetchAllMembers(guild)).values()]
        .filter((member) => !after || BigInt(member.id) > BigInt(after))
        .filter((member) => bots !== "only" || member.user.bot)
        .filter((member) => bots !== "exclude" || !member.user.bot)
        .filter((member) => !without_roles || member.roles.cache.size <= 1)
        .filter((member) => !roleId || member.roles.cache.has(roleId))
        .filter((member) => from === undefined || (member.joinedTimestamp ?? 0) > from)
        .filter((member) => to === undefined || (member.joinedTimestamp ?? 0) < to);
      const joined = (member: (typeof members)[number]) => member.joinedTimestamp ?? 0;
      if (sort === "newest") members.sort((a, b) => joined(b) - joined(a));
      else if (sort === "oldest") members.sort((a, b) => joined(a) - joined(b));
      else members.sort((a, b) => (BigInt(a.id) < BigInt(b.id) ? -1 : 1));
      return members.slice(0, limit).map(serializeMember);
    },
  });
