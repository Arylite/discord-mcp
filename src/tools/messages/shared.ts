import { type GuildTextBasedChannel, type Message, type MessageReaction, MessageType } from "discord.js";
import { z } from "zod";
import { ToolError } from "../../tooling.js";

export const MESSAGE_TYPE_NAMES = Object.keys(MessageType).filter((key) => Number.isNaN(Number(key))) as [
  string,
  ...string[],
];

export const messageTypeName = z.enum(MESSAGE_TYPE_NAMES);

export const DEFAULT_SYSTEM_TYPES = ["ChannelPinnedMessage"];

export const emojiField = z.string().min(1).describe("A unicode emoji (e.g. 👍) or a custom emoji as name:id.");

export async function fetchMessage(channel: GuildTextBasedChannel, messageId: string): Promise<Message<true>> {
  return channel.messages.fetch(messageId);
}

export function findReaction(message: Message, emoji: string): MessageReaction {
  const reaction = message.reactions.cache.find(
    (candidate) =>
      candidate.emoji.toString() === emoji ||
      candidate.emoji.name === emoji ||
      candidate.emoji.id === emoji ||
      `${candidate.emoji.name}:${candidate.emoji.id}` === emoji,
  );
  if (!reaction) throw new ToolError(`No reaction ${emoji} on message ${message.id}.`);
  return reaction;
}

export const MAX_SCAN = 1000;

/** Fetches up to `limit` most recent messages (newest first), paging through the channel history. */

export async function scanMessages(channel: GuildTextBasedChannel, limit: number): Promise<Message<true>[]> {
  const collected: Message<true>[] = [];
  let before: string | undefined;
  while (collected.length < limit) {
    const page = await channel.messages.fetch({ limit: Math.min(100, limit - collected.length), before });
    if (page.size === 0) break;
    collected.push(...page.values());
    before = page.last()?.id;
  }
  return collected;
}
