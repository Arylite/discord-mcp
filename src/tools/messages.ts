import type { GuildTextBasedChannel, Message, MessageReaction } from "discord.js";
import { z } from "zod";
import type { ToolFactory } from "../context.js";
import { embedSchema, reasonField, snowflake, toApiEmbed } from "../schemas.js";
import { serializeMessage } from "../serializers.js";
import { defineTool, ToolError } from "../tooling.js";

const emojiField = z.string().min(1).describe("A unicode emoji (e.g. 👍) or a custom emoji as name:id.");

async function fetchMessage(channel: GuildTextBasedChannel, messageId: string): Promise<Message<true>> {
  return channel.messages.fetch(messageId);
}

function findReaction(message: Message, emoji: string): MessageReaction {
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

const MAX_SCAN = 1000;

/** Fetches up to `limit` most recent messages (newest first), paging through the channel history. */
async function scanMessages(channel: GuildTextBasedChannel, limit: number): Promise<Message<true>[]> {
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

export const messageTools: ToolFactory = ({ client, resolve }) => [
  defineTool({
    name: "send_message",
    title: "Send message",
    description:
      "Send a message to a channel, optionally as a reply, with embeds or file attachments (by URL). @everyone and @here are blocked unless allow_everyone_mention is true.",
    access: "write",
    input: {
      channel_id: snowflake,
      content: z.string().max(2000).optional(),
      embeds: z.array(embedSchema).max(10).optional(),
      file_urls: z.array(z.url()).max(10).optional().describe("Public URLs to attach as files."),
      reply_to_message_id: snowflake.optional(),
      allow_everyone_mention: z.boolean().default(false),
    },
    handler: async ({ channel_id, content, embeds, file_urls, reply_to_message_id, allow_everyone_mention }) => {
      if (!content && !embeds?.length && !file_urls?.length) {
        throw new ToolError("Provide at least one of content, embeds or file_urls.");
      }
      const channel = await resolve.messageChannel(channel_id);
      const message = await channel.send({
        content,
        embeds: embeds?.map(toApiEmbed),
        files: file_urls,
        reply: reply_to_message_id ? { messageReference: reply_to_message_id } : undefined,
        allowedMentions: { parse: allow_everyone_mention ? ["users", "roles", "everyone"] : ["users", "roles"] },
      });
      return serializeMessage(message);
    },
  }),

  defineTool({
    name: "read_messages",
    title: "Read messages",
    description:
      "Read recent messages of a channel, returned oldest first. Page with before/after (message ids). Message content requires the MessageContent intent.",
    access: "read",
    untrusted: true,
    input: {
      channel_id: snowflake,
      limit: z.number().int().min(1).max(100).default(25),
      before: snowflake.optional(),
      after: snowflake.optional(),
      around: snowflake.optional(),
    },
    handler: async ({ channel_id, limit, before, after, around }) => {
      const channel = await resolve.messageChannel(channel_id);
      const messages = await channel.messages.fetch({ limit, before, after, around });
      return [...messages.values()].sort((a, b) => a.createdTimestamp - b.createdTimestamp).map(serializeMessage);
    },
  }),

  defineTool({
    name: "get_message",
    title: "Get message",
    description: "Get a single message by id.",
    access: "read",
    untrusted: true,
    input: { channel_id: snowflake, message_id: snowflake },
    handler: async ({ channel_id, message_id }) =>
      serializeMessage(await fetchMessage(await resolve.messageChannel(channel_id), message_id)),
  }),

  defineTool({
    name: "edit_message",
    title: "Edit message",
    description: "Edit a message previously sent by the bot.",
    access: "write",
    input: {
      channel_id: snowflake,
      message_id: snowflake,
      content: z.string().max(2000).optional(),
      embeds: z.array(embedSchema).max(10).optional(),
    },
    handler: async ({ channel_id, message_id, content, embeds }) => {
      const message = await fetchMessage(await resolve.messageChannel(channel_id), message_id);
      if (message.author.id !== client.user.id) {
        throw new ToolError("The bot can only edit its own messages.");
      }
      return serializeMessage(await message.edit({ content, embeds: embeds?.map(toApiEmbed) }));
    },
  }),

  defineTool({
    name: "delete_message",
    title: "Delete message",
    description: "Delete a message. Deleting other people's messages requires Manage Messages.",
    access: "destructive",
    input: { channel_id: snowflake, message_id: snowflake },
    handler: async ({ channel_id, message_id }) => {
      await (await fetchMessage(await resolve.messageChannel(channel_id), message_id)).delete();
      return `Deleted message ${message_id}.`;
    },
  }),

  defineTool({
    name: "bulk_delete_messages",
    title: "Bulk delete messages",
    description:
      "Delete the most recent 2-100 messages of a channel at once. Messages older than 14 days are skipped by Discord.",
    access: "destructive",
    input: { channel_id: snowflake, count: z.number().int().min(2).max(100) },
    handler: async ({ channel_id, count }) => {
      const channel = await resolve.messageChannel(channel_id);
      const deleted = await channel.bulkDelete(count, true);
      return `Deleted ${deleted.size} messages.`;
    },
  }),

  defineTool({
    name: "pin_message",
    title: "Pin message",
    description: "Pin a message in its channel.",
    access: "write",
    input: { channel_id: snowflake, message_id: snowflake, reason: reasonField },
    handler: async ({ channel_id, message_id, reason }) => {
      await (await fetchMessage(await resolve.messageChannel(channel_id), message_id)).pin(reason);
      return `Pinned message ${message_id}.`;
    },
  }),

  defineTool({
    name: "unpin_message",
    title: "Unpin message",
    description: "Unpin a message.",
    access: "write",
    input: { channel_id: snowflake, message_id: snowflake, reason: reasonField },
    handler: async ({ channel_id, message_id, reason }) => {
      await (await fetchMessage(await resolve.messageChannel(channel_id), message_id)).unpin(reason);
      return `Unpinned message ${message_id}.`;
    },
  }),

  defineTool({
    name: "list_pinned_messages",
    title: "List pinned messages",
    description: "List the pinned messages of a channel.",
    access: "read",
    untrusted: true,
    input: { channel_id: snowflake },
    handler: async ({ channel_id }) => {
      const channel = await resolve.messageChannel(channel_id);
      return (await channel.messages.fetchPins()).items.map((pin) => serializeMessage(pin.message));
    },
  }),

  defineTool({
    name: "add_reaction",
    title: "Add reaction",
    description: "Add a reaction to a message as the bot.",
    access: "write",
    input: { channel_id: snowflake, message_id: snowflake, emoji: emojiField },
    handler: async ({ channel_id, message_id, emoji }) => {
      await (await fetchMessage(await resolve.messageChannel(channel_id), message_id)).react(emoji);
      return `Reacted with ${emoji}.`;
    },
  }),

  defineTool({
    name: "remove_reaction",
    title: "Remove reaction",
    description:
      "Remove the bot's own reaction, or another user's reaction when user_id is given (requires Manage Messages).",
    access: "write",
    input: {
      channel_id: snowflake,
      message_id: snowflake,
      emoji: emojiField,
      user_id: snowflake.optional(),
    },
    handler: async ({ channel_id, message_id, emoji, user_id }) => {
      const message = await fetchMessage(await resolve.messageChannel(channel_id), message_id);
      await findReaction(message, emoji).users.remove(user_id ?? client.user.id);
      return `Removed reaction ${emoji}.`;
    },
  }),

  defineTool({
    name: "clear_reactions",
    title: "Clear reactions",
    description: "Remove all reactions from a message, or all reactions of one emoji when emoji is given.",
    access: "destructive",
    input: { channel_id: snowflake, message_id: snowflake, emoji: emojiField.optional() },
    handler: async ({ channel_id, message_id, emoji }) => {
      const message = await fetchMessage(await resolve.messageChannel(channel_id), message_id);
      if (emoji) await findReaction(message, emoji).remove();
      else await message.reactions.removeAll();
      return emoji ? `Removed all ${emoji} reactions.` : "Removed all reactions.";
    },
  }),

  defineTool({
    name: "list_reaction_users",
    title: "List reaction users",
    description: "List the users who reacted to a message with a given emoji.",
    access: "read",
    input: {
      channel_id: snowflake,
      message_id: snowflake,
      emoji: emojiField,
      limit: z.number().int().min(1).max(100).default(50),
    },
    handler: async ({ channel_id, message_id, emoji, limit }) => {
      const message = await fetchMessage(await resolve.messageChannel(channel_id), message_id);
      const users = await findReaction(message, emoji).users.fetch({ limit });
      return users.map((user) => ({ id: user.id, username: user.username, bot: user.bot }));
    },
  }),

  defineTool({
    name: "crosspost_message",
    title: "Publish announcement",
    description: "Publish a message of an announcement channel to all the channels following it.",
    access: "write",
    input: { channel_id: snowflake, message_id: snowflake },
    handler: async ({ channel_id, message_id }) => {
      const message = await fetchMessage(await resolve.messageChannel(channel_id), message_id);
      return serializeMessage(await message.crosspost());
    },
  }),

  defineTool({
    name: "send_typing",
    title: "Show typing indicator",
    description: "Make the bot appear to be typing in a channel for a few seconds.",
    access: "write",
    input: { channel_id: snowflake },
    handler: async ({ channel_id }) => {
      await (await resolve.messageChannel(channel_id)).sendTyping();
      return "Typing indicator sent.";
    },
  }),

  defineTool({
    name: "search_messages",
    title: "Search messages",
    description:
      "Search a channel's recent history by text, author or attachments. Bots have no server-side search, so this scans the latest scan_limit messages and filters them.",
    access: "read",
    untrusted: true,
    input: {
      channel_id: snowflake,
      query: z.string().min(1).optional().describe("Case-insensitive text the message must contain."),
      author_id: snowflake.optional(),
      has_attachments: z.boolean().optional(),
      has_embeds: z.boolean().optional(),
      pinned: z.boolean().optional(),
      scan_limit: z.number().int().min(1).max(MAX_SCAN).default(200),
      max_results: z.number().int().min(1).max(100).default(25),
    },
    handler: async ({ channel_id, query, author_id, has_attachments, has_embeds, pinned, scan_limit, max_results }) => {
      const channel = await resolve.messageChannel(channel_id);
      const needle = query?.toLowerCase();
      const matches = (await scanMessages(channel, scan_limit)).filter(
        (message) =>
          (!needle || message.content.toLowerCase().includes(needle)) &&
          (!author_id || message.author.id === author_id) &&
          (has_attachments === undefined || message.attachments.size > 0 === has_attachments) &&
          (has_embeds === undefined || message.embeds.length > 0 === has_embeds) &&
          (pinned === undefined || message.pinned === pinned),
      );
      return matches.slice(0, max_results).map(serializeMessage);
    },
  }),

  defineTool({
    name: "purge_user_messages",
    title: "Purge a user's messages",
    description:
      "Delete the recent messages of one user in a channel (scans the latest scan_limit messages; Discord ignores messages older than 14 days).",
    access: "destructive",
    input: {
      channel_id: snowflake,
      author_id: snowflake,
      scan_limit: z.number().int().min(1).max(MAX_SCAN).default(200),
    },
    handler: async ({ channel_id, author_id, scan_limit }) => {
      const channel = await resolve.messageChannel(channel_id);
      const targets = (await scanMessages(channel, scan_limit)).filter((message) => message.author.id === author_id);
      let deleted = 0;
      for (let start = 0; start < targets.length; start += 100) {
        deleted += (await channel.bulkDelete(targets.slice(start, start + 100), true)).size;
      }
      return `Deleted ${deleted} of ${targets.length} matching messages.`;
    },
  }),

  defineTool({
    name: "create_poll",
    title: "Create poll",
    description: "Send a poll to a channel.",
    access: "write",
    input: {
      channel_id: snowflake,
      question: z.string().min(1).max(300),
      answers: z.array(z.string().min(1).max(55)).min(2).max(10),
      duration_hours: z.number().int().min(1).max(768).default(24),
      allow_multiselect: z.boolean().default(false),
    },
    handler: async ({ channel_id, question, answers, duration_hours, allow_multiselect }) => {
      const channel = await resolve.messageChannel(channel_id);
      const message = await channel.send({
        poll: {
          question: { text: question },
          answers: answers.map((text) => ({ text })),
          duration: duration_hours,
          allowMultiselect: allow_multiselect,
        },
      });
      return serializeMessage(message);
    },
  }),

  defineTool({
    name: "get_poll_results",
    title: "Get poll results",
    description: "Read the current vote counts of a poll message.",
    access: "read",
    input: { channel_id: snowflake, message_id: snowflake },
    handler: async ({ channel_id, message_id }) => {
      const message = await fetchMessage(await resolve.messageChannel(channel_id), message_id);
      if (!message.poll) throw new ToolError(`Message ${message_id} is not a poll.`);
      return {
        question: message.poll.question.text,
        finalized: message.poll.resultsFinalized,
        expires_at: message.poll.expiresAt?.toISOString() ?? null,
        answers: message.poll.answers.map((answer) => ({ id: answer.id, text: answer.text, votes: answer.voteCount })),
      };
    },
  }),

  defineTool({
    name: "end_poll",
    title: "End poll",
    description: "End a poll immediately (only polls created by the bot).",
    access: "write",
    input: { channel_id: snowflake, message_id: snowflake },
    handler: async ({ channel_id, message_id }) => {
      const message = await fetchMessage(await resolve.messageChannel(channel_id), message_id);
      if (!message.poll) throw new ToolError(`Message ${message_id} is not a poll.`);
      await message.poll.end();
      return `Ended poll ${message_id}.`;
    },
  }),
];
