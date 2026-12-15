import {
  ChannelType,
  GuildExplicitContentFilter,
  GuildVerificationLevel,
  type PermissionsBitField,
  Routes,
} from "discord.js";
import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { hasCommunity } from "../guilds/has-community.js";
import { POWERFUL_PERMISSIONS } from "./shared.js";

export const getServerHealthTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "get_server_health",
    title: "Get server review facts",
    description:
      "Collect facts that are tedious to gather with several calls, without judging them: who holds powerful permissions (and @everyone), roles above the bot, roles with no members, channels without a topic, empty categories, incomplete forums, verification and filter levels, community status and AutoMod rule count. You decide what matters.",
    access: "read",
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => {
      const guild = resolve.guild(guild_id);
      await guild.roles.fetch();
      const botTop = guild.members.me?.roles.highest.position ?? 0;
      const roles = [...guild.roles.cache.values()].filter((role) => role.id !== guild.id);

      // One request instead of fetching every member; works without the Server Members intent.
      const counts = await client.rest.get(Routes.guildRoleMemberCounts(guild.id)).then(
        (found) => found as Record<string, number>,
        () => undefined,
      );
      const powerful = (permissions: PermissionsBitField) =>
        POWERFUL_PERMISSIONS.filter((name) => permissions.has(name));
      const channels = [...guild.channels.cache.values()].filter((channel) => !channel.isThread());
      const automod = await guild.autoModerationRules.fetch().then(
        (rules) => rules.size,
        () => null,
      );

      return {
        settings: {
          verification_level: GuildVerificationLevel[guild.verificationLevel],
          explicit_content_filter: GuildExplicitContentFilter[guild.explicitContentFilter],
          mfa_level: guild.mfaLevel,
          community: hasCommunity(guild),
          rules_channel_id: guild.rulesChannelId,
          automod_rule_count: automod,
        },
        everyone_powerful_permissions: powerful(guild.roles.everyone.permissions),
        roles_with_powerful_permissions: roles
          .filter((role) => !role.managed)
          .map((role) => ({
            id: role.id,
            name: role.name,
            members: counts?.[role.id] ?? null,
            permissions: powerful(role.permissions),
          }))
          .filter((role) => role.permissions.length > 0),
        roles_at_or_above_bot: roles
          .filter((role) => !role.managed && role.position >= botTop)
          .map((role) => ({ id: role.id, name: role.name })),
        roles_without_members: counts
          ? roles.filter((role) => !role.managed && !counts[role.id]).map((role) => ({ id: role.id, name: role.name }))
          : "unknown: member counts could not be read",
        channels_without_topic: channels
          .filter((channel) =>
            [ChannelType.GuildText, ChannelType.GuildAnnouncement, ChannelType.GuildForum].includes(channel.type),
          )
          .filter((channel) => !("topic" in channel && channel.topic))
          .map((channel) => ({ id: channel.id, name: channel.name })),
        empty_categories: channels
          .filter(
            (channel) =>
              channel.type === ChannelType.GuildCategory && !channels.some((other) => other.parentId === channel.id),
          )
          .map((channel) => ({ id: channel.id, name: channel.name })),
        forums: channels
          .filter((channel) => channel.type === ChannelType.GuildForum)
          .map((channel) => ({
            id: channel.id,
            name: channel.name,
            has_guidelines: Boolean("topic" in channel && channel.topic),
            tag_count: "availableTags" in channel ? channel.availableTags.length : 0,
            has_default_reaction: "defaultReactionEmoji" in channel && channel.defaultReactionEmoji !== null,
          })),
        note: "Channels the bot cannot view are not listed (Discord hides them from bots without View Channel).",
      };
    },
  });
