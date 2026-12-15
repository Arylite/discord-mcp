import { PermissionsBitField } from "discord.js";
import type { ToolContext } from "../../context.js";
import { channelRef } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { assertPermissionOverwritable } from "./shared.js";
import { childrenOf, isSyncedWith } from "./sync.js";

export const listChannelPermissionsTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "list_channel_permissions",
    title: "List channel permission overwrites",
    description:
      "List the permission overwrites of a channel or category, with role names. For a channel it says whether it is synced with its category; for a category it lists which of its channels are synced (they follow the category) and which have their own overwrites.",
    access: "read",
    untrusted: true,
    input: { channel_id: channelRef },
    handler: async ({ channel_id }) => {
      const channel = await resolve.channel(channel_id);
      assertPermissionOverwritable(channel);
      const overwrites = channel.permissionOverwrites.cache.map((overwrite) => ({
        target_id: overwrite.id,
        target_type: overwrite.type === 0 ? "role" : "member",
        target_name:
          overwrite.type === 0
            ? overwrite.id === channel.guild.id
              ? "@everyone"
              : (channel.guild.roles.cache.get(overwrite.id)?.name ?? null)
            : (channel.guild.members.cache.get(overwrite.id)?.displayName ?? null),
        allow: new PermissionsBitField(overwrite.allow).toArray(),
        deny: new PermissionsBitField(overwrite.deny).toArray(),
      }));
      const category = channel.parentId ? channel.guild.channels.cache.get(channel.parentId) : undefined;
      const { synced, custom } = childrenOf(channel);
      return {
        channel: channel.name,
        overwrites,
        ...(category && "permissionOverwrites" in category
          ? { category: category.name, synced_with_category: isSyncedWith(category, channel) }
          : {}),
        ...(synced.length + custom.length > 0
          ? {
              synced_channels: synced.map((child) => child.name),
              channels_with_own_overwrites: custom.map((child) => child.name),
            }
          : {}),
      };
    },
  });
