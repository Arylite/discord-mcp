import { PermissionsBitField } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import {
  guildIdField,
  hexColor,
  parseHexColor,
  permissionName,
  reasonField,
  roleRef,
  verboseField,
} from "../../schemas.js";
import { serializeRole, serializeRoleBrief } from "../../serializers.js";
import { defineTool, ToolError } from "../../tooling.js";

export const editRoleTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "edit_role",
    title: "Edit role",
    description: "Edit a role. When permissions is given it replaces the role's whole permission set.",
    access: "write",
    input: {
      guild_id: guildIdField,
      role_id: roleRef,
      name: z.string().min(1).max(100).optional(),
      color: hexColor.optional(),
      hoist: z.boolean().optional(),
      mentionable: z.boolean().optional(),
      permissions: z.array(permissionName).optional().describe("Replaces the whole permission set."),
      add_permissions: z.array(permissionName).optional().describe("Add these, keep the others."),
      remove_permissions: z.array(permissionName).optional().describe("Remove these, keep the others."),
      position: z.number().int().min(1).optional(),
      verbose: verboseField,
      reason: reasonField,
    },
    handler: async ({ guild_id, verbose, role_id, color, add_permissions, remove_permissions, ...rest }) => {
      const role = await resolve.role(role_id, guild_id);
      if ((add_permissions || remove_permissions) && rest.permissions) {
        throw new ToolError("Give either permissions (replace) or add_permissions/remove_permissions, not both.");
      }
      const adjusted =
        add_permissions || remove_permissions
          ? new PermissionsBitField(role.permissions)
              .add(add_permissions ?? [])
              .remove(remove_permissions ?? [])
              .toArray()
          : rest.permissions;
      const edited = await role.edit({
        ...rest,
        permissions: adjusted,
        colors: color === undefined ? undefined : { primaryColor: parseHexColor(color) },
      });
      return verbose ? serializeRole(edited) : serializeRoleBrief(edited);
    },
  });
