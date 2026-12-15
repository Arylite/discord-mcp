import type { Guild, Webhook } from "discord.js";
import { ToolError } from "../../tooling.js";

export function serializeWebhook(webhook: Webhook, includeUrl = false) {
  return {
    id: webhook.id,
    name: webhook.name,
    channel_id: webhook.channelId,
    owner_id: webhook.owner && "id" in webhook.owner ? webhook.owner.id : null,
    // The URL embeds the webhook token: only return it when it was just created.
    ...(includeUrl ? { url: webhook.url } : {}),
  };
}

export async function findWebhook(guild: Guild, webhookId: string): Promise<Webhook> {
  const webhook = (await guild.fetchWebhooks()).get(webhookId);
  if (!webhook) throw new ToolError(`Webhook ${webhookId} not found in guild ${guild.id}.`);
  return webhook;
}
