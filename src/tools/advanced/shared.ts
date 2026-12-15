import { type Client, Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { ToolError } from "../../tooling.js";

export const MAX_TARGET_USERS = 1000;

export async function postPlatformWebhook(
  client: Client,
  webhookId: string,
  platform: "slack" | "github",
  payload: Record<string, unknown>,
  threadId: string | undefined,
  headers?: Record<string, string>,
): Promise<unknown> {
  const webhook = await client.fetchWebhook(webhookId);
  if (!webhook.token) throw new ToolError(`Webhook ${webhookId} has no token the bot can use.`);
  const query = new URLSearchParams({ wait: "true" });
  if (threadId) query.set("thread_id", threadId);
  return client.rest.post(Routes.webhookPlatform(webhook.id, webhook.token, platform), {
    body: payload,
    query,
    headers,
    auth: false,
  });
}

export function prepare({ client }: ToolContext) {
  const applicationId = client.application.id;
  return { applicationId };
}
