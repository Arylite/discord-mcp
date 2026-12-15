import { ChannelType, PermissionFlagsBits } from "discord.js";
import type { ToolContext } from "../../context.js";
import { guildIdField, roleRef } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const getRoleAccessTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "get_role_access",
    title: "Get what a role can access",
    description:
      "Answer 'which channels can this role see or write in': channels grouped by category, each marked can_send (text) or can_connect (voice), after base permissions, overwrites and Administrator. Channels the role cannot see are only counted. Computed from what the server knows, so channels the bot cannot see are not covered.",
    access: "read",
    untrusted: true,
    input: { guild_id: guildIdField, role_id: roleRef },
    handler: async ({ guild_id, role_id }) => {
      const role = await resolve.role(role_id, guild_id);
      const guild = role.guild;
      const visible: Record<string, { name: string; can_send?: boolean; can_connect?: boolean }[]> = {};
      let hidden = 0;
      for (const channel of guild.channels.cache.values()) {
        if (channel.isThread() || channel.type === ChannelType.GuildCategory) continue;
        const permissions = channel.permissionsFor(role);
        if (!permissions?.has(PermissionFlagsBits.ViewChannel)) {
          hidden++;
          continue;
        }
        const category = channel.parent?.name ?? "(no category)";
        const voice = channel.isVoiceBased();
        const group = visible[category] ?? [];
        visible[category] = group;
        group.push({
          name: channel.name,
          ...(voice
            ? { can_connect: permissions.has(PermissionFlagsBits.Connect) }
            : { can_send: permissions.has(PermissionFlagsBits.SendMessages) }),
        });
      }
      return {
        role: role.name,
        administrator: role.permissions.has(PermissionFlagsBits.Administrator),
        channels_by_category: visible,
        channels_it_cannot_see: hidden,
      };
    },
  });
