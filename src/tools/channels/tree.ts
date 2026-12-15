import { ChannelType, type Guild, type NonThreadGuildBasedChannel } from "discord.js";
import { serializeChannel } from "../../serializers.js";
import { channelGroup } from "./channel-group.js";

function channelsOf(guild: Guild): NonThreadGuildBasedChannel[] {
  return [...guild.channels.cache.values()]
    .filter((channel): channel is NonThreadGuildBasedChannel => !channel.isThread())
    .sort((a, b) => a.rawPosition - b.rawPosition);
}

export function flatChannels(guild: Guild) {
  return channelsOf(guild).map(serializeChannel);
}

const brief = (channel: NonThreadGuildBasedChannel) => ({
  id: channel.id,
  name: channel.name,
  type: ChannelType[channel.type],
  position: channel.position,
  topic: "topic" in channel ? channel.topic : null,
});

/** Text-like channels first, then voice-like ones, each group by position (how Discord shows a category). */
function inDisplayOrder(channels: NonThreadGuildBasedChannel[]): NonThreadGuildBasedChannel[] {
  const voice = (channel: NonThreadGuildBasedChannel) => (channelGroup(channel.type) === "voice" ? 1 : 0);
  return [...channels].sort((a, b) => voice(a) - voice(b) || a.rawPosition - b.rawPosition);
}

/** Categories in order, each with its channels in display order, then the channels without a category. */
export function channelTree(guild: Guild) {
  const channels = channelsOf(guild);
  const categories = channels.filter((channel) => channel.type === ChannelType.GuildCategory);
  return {
    categories: categories.map((category) => ({
      ...brief(category),
      channels: inDisplayOrder(channels.filter((channel) => channel.parentId === category.id)).map(brief),
    })),
    uncategorized: channels
      .filter((channel) => channel.type !== ChannelType.GuildCategory && !channel.parentId)
      .map(brief),
  };
}
