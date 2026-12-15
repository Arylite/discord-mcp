import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { urlToDataUri } from "../../media.js";
import { guildIdField, hexColor, parseHexColor, permissionName, reasonField, verboseField } from "../../schemas.js";
import { serializeRole, serializeRoleBrief } from "../../serializers.js";
import { defineTool } from "../../tooling.js";
import { roleStyle } from "./shared.js";

export const createRoleTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "create_role",
    title: "Create role",
    description:
      "Create a role with optional color, icon, display and permission settings. New roles start at the bottom of the hierarchy; pass position to place the role higher.",
    access: "write",
    input: {
      guild_id: guildIdField,
      name: z.string().min(1).max(100),
      color: hexColor.optional(),
      hoist: z.boolean().optional().describe("Show members of this role separately in the member list."),
      mentionable: z.boolean().optional(),
      permissions: z.array(permissionName).optional(),
      ...roleStyle,
      position: z.number().int().min(1).optional().describe("Position in the hierarchy (higher = more powerful)."),
      verbose: verboseField,
      reason: reasonField,
    },
    handler: async ({ guild_id, verbose, color, icon_url, unicode_emoji, ...rest }) => {
      const role = await resolve.guild(guild_id).roles.create({
        ...rest,
        colors: color === undefined ? undefined : { primaryColor: parseHexColor(color) },
        icon: icon_url ? await urlToDataUri(icon_url) : undefined,
        unicodeEmoji: unicode_emoji,
      });
      return verbose ? serializeRole(role) : serializeRoleBrief(role);
    },
  });
