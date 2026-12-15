import { PermissionFlagsBits, type PermissionsString } from "discord.js";
import type { ToolContext } from "../../context.js";
import { channelRef } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { assertPermissionOverwritable } from "./shared.js";

const CHECKED: readonly PermissionsString[] = [
  "ViewChannel",
  "SendMessages",
  "ManageMessages",
  "Connect",
  "ManageChannels",
];

export const getChannelAccessTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "get_channel_access",
    title: "Get who can access a channel",
    description:
      "Answer 'who can see or use this channel': for every role, and every member that has their own overwrite, the effective result for ViewChannel, SendMessages, ManageMessages, Connect and ManageChannels, after base permissions, overwrites and Administrator. Roles that cannot see the channel are only counted. Computed from what the server knows of roles and overwrites, so a channel the bot cannot see is not covered.",
    access: "read",
    untrusted: true,
    input: { channel_id: channelRef },
    handler: async ({ channel_id }) => {
      const channel = await resolve.channel(channel_id);
      assertPermissionOverwritable(channel);
      const guild = channel.guild;
      const summarize = (permissions: Readonly<{ has(p: bigint): boolean }> | null) =>
        permissions
          ? Object.fromEntries(CHECKED.map((name) => [name, permissions.has(PermissionFlagsBits[name])]))
          : null;
      const roles = [...guild.roles.cache.values()].map((role) => ({
        name: role.id === guild.id ? "@everyone" : role.name,
        id: role.id,
        access: summarize(channel.permissionsFor(role)),
      }));
      const seeing = roles.filter((role) => role.access?.ViewChannel);
      const members = channel.permissionOverwrites.cache
        .filter((overwrite) => overwrite.type === 1)
        .map((overwrite) => {
          const member = guild.members.cache.get(overwrite.id);
          return {
            id: overwrite.id,
            name: member?.displayName ?? null,
            access: member ? summarize(channel.permissionsFor(member)) : null,
          };
        });
      return {
        channel: channel.name,
        roles_that_can_see: seeing.map(({ name, id, access }) => ({ name, id, ...access })),
        roles_that_cannot_see: roles.length - seeing.length,
        members_with_own_overwrite: members,
      };
    },
  });
