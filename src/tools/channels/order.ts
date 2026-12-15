import { ChannelType, type Guild } from "discord.js";
import type { Resolvers } from "../../resolvers.js";
import { ToolError } from "../../tooling.js";
import { channelGroup } from "./channel-group.js";

interface Group {
  category: string | null;
  channels: string[];
}

interface Placement {
  channel: string;
  position: number;
  parent: string | null;
}

/** Turns the requested order into explicit positions, validating every reference before anything moves. */
async function planPlacements(
  resolve: Resolvers,
  guild: Guild,
  order: readonly Group[],
  categoryOrder: readonly string[] | undefined,
): Promise<Placement[]> {
  const placements: Placement[] = [];
  const seen = new Set<string>();
  const claim = (id: string, name: string) => {
    if (seen.has(id)) throw new ToolError(`#${name} appears twice in the requested order. Nothing was moved.`);
    seen.add(id);
  };

  for (const [index, ref] of (categoryOrder ?? []).entries()) {
    const category = await resolve.channel(ref, guild.id);
    if (category.type !== ChannelType.GuildCategory)
      throw new ToolError(`"${ref}" is not a category. Nothing was moved.`);
    claim(category.id, category.name);
    placements.push({ channel: category.id, position: index, parent: null });
  }
  for (const group of order) {
    const parent = group.category ? await resolve.channel(group.category, guild.id) : undefined;
    if (parent && parent.type !== ChannelType.GuildCategory) {
      throw new ToolError(`"${group.category}" is not a category. Nothing was moved.`);
    }
    const counters = { category: 0, text: 0, voice: 0 };
    for (const ref of group.channels) {
      const channel = await resolve.channel(ref, guild.id);
      claim(channel.id, channel.name);
      // Positions count text-like and voice-like channels separately, as Discord does.
      placements.push({
        channel: channel.id,
        position: counters[channelGroup(channel.type)]++,
        parent: parent?.id ?? null,
      });
    }
  }
  return placements;
}

/**
 * Discord accepts only one parent change per request, and a parent sent unchanged counts as one.
 * So each channel that really changes category is moved on its own, then the whole order is sent
 * without parents.
 */
async function sendPlacements(guild: Guild, placements: readonly Placement[]): Promise<void> {
  const current = await guild.channels.fetch();
  const moving = placements.filter((placement) => {
    const channel = current.get(placement.channel);
    return channel && channel.type !== ChannelType.GuildCategory && (channel.parentId ?? null) !== placement.parent;
  });
  for (const placement of moving) {
    await guild.channels.setPositions([
      { channel: placement.channel, position: placement.position, parent: placement.parent },
    ]);
  }
  await guild.channels.setPositions(placements.map(({ channel, position }) => ({ channel, position })));
}

/** Applies the order, then reads it back from Discord so the caller sees what really happened. */
export async function applyChannelOrder(
  resolve: Resolvers,
  guild: Guild,
  order: readonly Group[],
  categoryOrder: readonly string[] | undefined,
) {
  const placements = await planPlacements(resolve, guild, order, categoryOrder);
  if (placements.length === 0) throw new ToolError("Give at least one group in order or a category_order.");

  await sendPlacements(guild, placements);
  const fresh = await guild.channels.fetch();

  const misplaced = placements.flatMap((placement) => {
    const channel = fresh.get(placement.channel);
    if (!channel) return [];
    const siblings = [...fresh.values()]
      .filter(
        (other) => other?.parentId === channel.parentId && channelGroup(other.type) === channelGroup(channel.type),
      )
      .sort((a, b) => (a?.position ?? 0) - (b?.position ?? 0));
    const actual = siblings.findIndex((other) => other?.id === channel.id);
    const wrongParent = (channel.parentId ?? null) !== placement.parent && channel.type !== ChannelType.GuildCategory;
    return actual === placement.position && !wrongParent
      ? []
      : [
          {
            channel: channel.name,
            wanted_position: placement.position,
            actual_position: actual,
            wanted_category: placement.parent,
            actual_category: channel.parentId,
          },
        ];
  });
  return {
    moved: placements.length,
    all_in_place: misplaced.length === 0,
    ...(misplaced.length > 0 ? { not_in_place: misplaced } : {}),
  };
}
