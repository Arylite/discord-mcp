import type { Guild, Webhook } from "discord.js";
import { z } from "zod";
import type { ToolFactory } from "../context.js";
import { embedSchema, guildIdField, reasonField, snowflake, toApiEmbed } from "../schemas.js";
import { defineTool, ToolError } from "../tooling.js";

function serializeWebhook(webhook: Webhook, includeUrl = false) {
  return {
    id: webhook.id,
    name: webhook.name,
    channel_id: webhook.channelId,
    owner_id: webhook.owner && "id" in webhook.owner ? webhook.owner.id : null,
    // The URL embeds the webhook token: only return it when it was just created.
    ...(includeUrl ? { url: webhook.url } : {}),
  };
}

async function findWebhook(guild: Guild, webhookId: string): Promise<Webhook> {
  const webhook = (await guild.fetchWebhooks()).get(webhookId);
  if (!webhook) throw new ToolError(`Webhook ${webhookId} not found in guild ${guild.id}.`);
  return webhook;
}

export const webhookTools: ToolFactory = ({ resolve }) => [
  defineTool({
    name: "list_webhooks",
    title: "List webhooks",
    description: "List the webhooks of a guild, or of a single channel when channel_id is given.",
    access: "read",
    input: { guild_id: guildIdField, channel_id: snowflake.optional() },
    handler: async ({ guild_id, channel_id }) => {
      const webhooks = await resolve.guild(guild_id).fetchWebhooks();
      return webhooks
        .filter((webhook) => !channel_id || webhook.channelId === channel_id)
        .map((webhook) => serializeWebhook(webhook));
    },
  }),

  defineTool({
    name: "create_webhook",
    title: "Create webhook",
    description: "Create a webhook in a channel. The returned URL is a secret: anyone with it can post in the channel.",
    access: "write",
    input: {
      channel_id: snowflake,
      name: z.string().min(1).max(80),
      avatar_url: z.url().optional(),
      reason: reasonField,
    },
    handler: async ({ channel_id, name, avatar_url, reason }) => {
      const channel = await resolve.channel(channel_id);
      if (!("createWebhook" in channel)) {
        throw new ToolError(`Channel ${channel.name} does not support webhooks.`);
      }
      return serializeWebhook(await channel.createWebhook({ name, avatar: avatar_url, reason }), true);
    },
  }),

  defineTool({
    name: "edit_webhook",
    title: "Edit webhook",
    description: "Rename a webhook, change its avatar or move it to another channel.",
    access: "write",
    input: {
      guild_id: guildIdField,
      webhook_id: snowflake,
      name: z.string().min(1).max(80).optional(),
      avatar_url: z.url().optional(),
      channel_id: snowflake.optional(),
      reason: reasonField,
    },
    handler: async ({ guild_id, webhook_id, name, avatar_url, channel_id, reason }) => {
      const webhook = await findWebhook(resolve.guild(guild_id), webhook_id);
      return serializeWebhook(await webhook.edit({ name, avatar: avatar_url, channel: channel_id, reason }));
    },
  }),

  defineTool({
    name: "delete_webhook",
    title: "Delete webhook",
    description: "Permanently delete a webhook.",
    access: "destructive",
    input: { guild_id: guildIdField, webhook_id: snowflake, reason: reasonField },
    handler: async ({ guild_id, webhook_id, reason }) => {
      const webhook = await findWebhook(resolve.guild(guild_id), webhook_id);
      await webhook.delete(reason);
      return `Deleted webhook ${webhook_id}.`;
    },
  }),

  defineTool({
    name: "execute_webhook",
    title: "Send message through webhook",
    description:
      "Post a message through a webhook the bot owns, with a custom username and avatar. Useful for bridges and announcements.",
    access: "write",
    input: {
      guild_id: guildIdField,
      webhook_id: snowflake,
      content: z.string().max(2000).optional(),
      embeds: z.array(embedSchema).max(10).optional(),
      username: z.string().min(1).max(80).optional(),
      avatar_url: z.url().optional(),
      thread_id: snowflake.optional().describe("Post inside this thread of the webhook's channel."),
    },
    handler: async ({ guild_id, webhook_id, content, embeds, username, avatar_url, thread_id }) => {
      if (!content && !embeds?.length) throw new ToolError("Provide content or embeds.");
      const webhook = await findWebhook(resolve.guild(guild_id), webhook_id);
      const message = await webhook.send({
        content,
        embeds: embeds?.map(toApiEmbed),
        username,
        avatarURL: avatar_url,
        threadId: thread_id,
        allowedMentions: { parse: ["users", "roles"] },
      });
      return { id: message.id, channel_id: message.channelId };
    },
  }),

  defineTool({
    name: "edit_webhook_message",
    title: "Edit webhook message",
    description: "Edit a message previously posted through a webhook the bot owns.",
    access: "write",
    input: {
      guild_id: guildIdField,
      webhook_id: snowflake,
      message_id: snowflake,
      content: z.string().max(2000).optional(),
      embeds: z.array(embedSchema).max(10).optional(),
      thread_id: snowflake.optional(),
    },
    handler: async ({ guild_id, webhook_id, message_id, content, embeds, thread_id }) => {
      const webhook = await findWebhook(resolve.guild(guild_id), webhook_id);
      const message = await webhook.editMessage(message_id, {
        content,
        embeds: embeds?.map(toApiEmbed),
        threadId: thread_id,
      });
      return { id: message.id, channel_id: message.channelId };
    },
  }),

  defineTool({
    name: "delete_webhook_message",
    title: "Delete webhook message",
    description: "Delete a message posted through a webhook the bot owns.",
    access: "destructive",
    input: { guild_id: guildIdField, webhook_id: snowflake, message_id: snowflake, thread_id: snowflake.optional() },
    handler: async ({ guild_id, webhook_id, message_id, thread_id }) => {
      const webhook = await findWebhook(resolve.guild(guild_id), webhook_id);
      await webhook.deleteMessage(message_id, thread_id);
      return `Deleted webhook message ${message_id}.`;
    },
  }),
];
