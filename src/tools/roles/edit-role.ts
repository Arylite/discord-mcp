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
import { defineTool } from "../../tooling.js";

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
      permissions: z.array(permissionName).optional(),
      position: z.number().int().min(1).optional(),
      verbose: verboseField,
      reason: reasonField,
    },
    handler: async ({ guild_id, verbose, role_id, color, ...rest }) => {
      const role = await resolve.role(role_id, guild_id);
      const edited = await role.edit({
        ...rest,
        colors: color === undefined ? undefined : { primaryColor: parseHexColor(color) },
      });
      return verbose ? serializeRole(edited) : serializeRoleBrief(edited);
    },
  });
