import { ChannelType, type GuildBasedChannel } from "discord.js";

/** What depends on a channel: its children, its webhooks, and the guild settings that point to it. */
export async function findReferences(channel: GuildBasedChannel) {
  const guild = channel.guild;
  const settings = {
    rules_channel: guild.rulesChannelId,
    community_updates_channel: guild.publicUpdatesChannelId,
    system_messages_channel: guild.systemChannelId,
    afk_channel: guild.afkChannelId,
    safety_alerts_channel: guild.safetyAlertsChannelId,
    widget_channel: guild.widgetChannelId,
  };
  const webhooks =
    "fetchWebhooks" in channel
      ? await channel.fetchWebhooks().then(
          (found) => found.size,
          () => null,
        )
      : 0;
  return {
    type: ChannelType[channel.type],
    child_channels:
      channel.type === ChannelType.GuildCategory
        ? guild.channels.cache.filter((other) => other.parentId === channel.id).map((other) => other.name)
        : [],
    webhooks,
    used_by_server_settings: Object.entries(settings)
      .filter(([, id]) => id === channel.id)
      .map(([name]) => name),
  };
}
