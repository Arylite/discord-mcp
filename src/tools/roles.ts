import { z } from "zod";
import type { ToolFactory } from "../context.js";
import { guildIdField, hexColor, parseHexColor, permissionName, reasonField, snowflake } from "../schemas.js";
import { serializeRole } from "../serializers.js";
import { defineTool } from "../tooling.js";

export const roleTools: ToolFactory = ({ resolve }) => [
  defineTool({
    name: "list_roles",
    title: "List roles",
    description: "List the roles of a guild, highest position first.",
    access: "read",
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => {
      // The gateway keeps every role in cache, so this needs no API request.
      return [...resolve.guild(guild_id).roles.cache.values()]
        .sort((a, b) => b.position - a.position)
        .map(serializeRole);
    },
  }),

  defineTool({
    name: "create_role",
    title: "Create role",
    description: "Create a role with optional color, display and permission settings.",
    access: "write",
    input: {
      guild_id: guildIdField,
      name: z.string().min(1).max(100),
      color: hexColor.optional(),
      hoist: z.boolean().optional().describe("Show members of this role separately in the member list."),
      mentionable: z.boolean().optional(),
      permissions: z.array(permissionName).optional(),
      reason: reasonField,
    },
    handler: async ({ guild_id, color, ...rest }) => {
      const role = await resolve.guild(guild_id).roles.create({
        ...rest,
        colors: color === undefined ? undefined : { primaryColor: parseHexColor(color) },
      });
      return serializeRole(role);
    },
  }),

  defineTool({
    name: "edit_role",
    title: "Edit role",
    description: "Edit a role. When permissions is given it replaces the role's whole permission set.",
    access: "write",
    input: {
      guild_id: guildIdField,
      role_id: snowflake,
      name: z.string().min(1).max(100).optional(),
      color: hexColor.optional(),
      hoist: z.boolean().optional(),
      mentionable: z.boolean().optional(),
      permissions: z.array(permissionName).optional(),
      position: z.number().int().min(1).optional(),
      reason: reasonField,
    },
    handler: async ({ guild_id, role_id, color, ...rest }) => {
      const role = await resolve.role(role_id, guild_id);
      const edited = await role.edit({
        ...rest,
        colors: color === undefined ? undefined : { primaryColor: parseHexColor(color) },
      });
      return serializeRole(edited);
    },
  }),

  defineTool({
    name: "delete_role",
    title: "Delete role",
    description: "Permanently delete a role. Members lose it immediately.",
    access: "destructive",
    input: { guild_id: guildIdField, role_id: snowflake, reason: reasonField },
    handler: async ({ guild_id, role_id, reason }) => {
      const role = await resolve.role(role_id, guild_id);
      await role.delete(reason);
      return `Deleted role ${role.name} (${role_id}).`;
    },
  }),

  defineTool({
    name: "add_role_to_member",
    title: "Add role to member",
    description: "Give a role to a member.",
    access: "write",
    input: { guild_id: guildIdField, user_id: snowflake, role_id: snowflake, reason: reasonField },
    handler: async ({ guild_id, user_id, role_id, reason }) => {
      const member = await resolve.member(user_id, guild_id);
      await member.roles.add(role_id, reason);
      return `Added role ${role_id} to ${member.user.username}.`;
    },
  }),

  defineTool({
    name: "remove_role_from_member",
    title: "Remove role from member",
    description: "Take a role away from a member.",
    access: "write",
    input: { guild_id: guildIdField, user_id: snowflake, role_id: snowflake, reason: reasonField },
    handler: async ({ guild_id, user_id, role_id, reason }) => {
      const member = await resolve.member(user_id, guild_id);
      await member.roles.remove(role_id, reason);
      return `Removed role ${role_id} from ${member.user.username}.`;
    },
  }),

  defineTool({
    name: "create_roles",
    title: "Create several roles",
    description: "Create many roles in one call (e.g. when setting up a server). Roles are created in order.",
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
          }),
        )
        .min(1)
        .max(50),
      reason: reasonField,
    },
    handler: async ({ guild_id, roles, reason }) => {
      const guild = resolve.guild(guild_id);
      const created = [];
      for (const { color, ...role } of roles) {
        created.push(
          serializeRole(
            await guild.roles.create({
              ...role,
              colors: color === undefined ? undefined : { primaryColor: parseHexColor(color) },
              reason,
            }),
          ),
        );
      }
      return created;
    },
  }),

  defineTool({
    name: "reorder_roles",
    title: "Reorder roles",
    description: "Set the position of several roles at once. Higher position = higher in the hierarchy.",
    access: "write",
    input: {
      guild_id: guildIdField,
      positions: z
        .array(z.object({ role_id: snowflake, position: z.number().int().min(1) }))
        .min(1)
        .max(250),
    },
    handler: async ({ guild_id, positions }) => {
      await resolve
        .guild(guild_id)
        .roles.setPositions(positions.map((entry) => ({ role: entry.role_id, position: entry.position })));
      return `Reordered ${positions.length} roles.`;
    },
  }),
];
