import type { Role } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { urlToDataUri } from "../../media.js";
import { removeNewestFirst, rolledBack } from "../../rollback.js";
import {
  guildIdField,
  hexColor,
  parseHexColor,
  permissionName,
  reasonField,
  snowflake,
  verboseField,
} from "../../schemas.js";
import { serializeRole, serializeRoleBrief } from "../../serializers.js";
import { defineTool } from "../../tooling.js";
import { arrangeRolesBelow, assertRoomBelow, botHighestRole } from "./arrange-roles-below.js";
import { roleStyle } from "./shared.js";

export const createRolesTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "create_roles",
    title: "Create several roles",
    description:
      "Create many roles in one call. By default they are arranged in the order given (first = highest) just below the bot's own highest role, so the hierarchy matches your list instead of all roles landing at position 1.",
    access: "write",
    input: {
      guild_id: guildIdField,
      roles: z
        .array(
          z.object({
            name: z.string().min(1).max(100),
            color: hexColor.optional(),
            hoist: z.boolean().optional(),
            mentionable: z.boolean().optional(),
            permissions: z.array(permissionName).optional(),
            ...roleStyle,
          }),
        )
        .min(1)
        .max(50),
      arrange: z.boolean().default(true).describe("Order the new roles as listed, below the bot's highest role."),
      below_role_id: snowflake
        .optional()
        .describe("Place the new roles just under this role instead of under the bot."),
      dry_run: z.boolean().default(false).describe("Only report what would be created."),
      verbose: verboseField,
      reason: reasonField,
    },
    handler: async ({ guild_id, roles, arrange, below_role_id, dry_run, verbose, reason }) => {
      const guild = resolve.guild(guild_id);
      const below = below_role_id ? await resolve.role(below_role_id, guild_id) : await botHighestRole(guild);
      if (arrange && below) assertRoomBelow(roles.length, below.position, `role ${below.name}`);
      const taken = roles.filter((role) => guild.roles.cache.some((existing) => existing.name === role.name));
      if (dry_run) {
        return {
          dry_run: true,
          would_create: roles.map((role) => role.name),
          already_existing_names: taken.map((role) => role.name),
        };
      }
      const created: Role[] = [];
      try {
        for (const { color, icon_url, unicode_emoji, ...role } of roles) {
          created.push(
            await guild.roles.create({
              ...role,
              colors: color === undefined ? undefined : { primaryColor: parseHexColor(color) },
              icon: icon_url ? await urlToDataUri(icon_url) : undefined,
              unicodeEmoji: unicode_emoji,
              reason,
            }),
          );
        }
        if (arrange && below) {
          await arrangeRolesBelow(
            guild,
            created.map((role) => role.id),
            below.id,
          );
        }
      } catch (error) {
        const removed = await removeNewestFirst(created, (role) => role.delete(reason));
        throw rolledBack(error, removed, created.length, "roles");
      }
      const current = created.map((role) => guild.roles.cache.get(role.id) ?? role);
      return current.map(verbose ? serializeRole : serializeRoleBrief);
    },
  });
