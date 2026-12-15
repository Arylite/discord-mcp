import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { urlToDataUri } from "../../media.js";
import { channelRef, reasonField } from "../../schemas.js";
import { defineTool, ToolError } from "../../tooling.js";
import { serializeWebhook } from "./shared.js";

export const createWebhookTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "create_webhook",
    title: "Create webhook",
    description:
      "Create a webhook in a channel. Its URL is a secret (anyone with it can post in the channel), so it is hidden unless reveal_url is true; execute_webhook works with the webhook id.",
    access: "write",
    input: {
      channel_id: channelRef,
      name: z.string().min(1).max(80),
      avatar_url: z.url().optional(),
      reveal_url: z
        .boolean()
        .default(false)
        .describe("Include the secret webhook URL in the reply. Off by default so it stays out of the conversation."),
      reason: reasonField,
    },
    handler: async ({ channel_id, name, avatar_url, reveal_url, reason }) => {
      const channel = await resolve.channel(channel_id);
      if (!("createWebhook" in channel)) {
        throw new ToolError(`Channel ${channel.name} does not support webhooks.`);
      }
      return serializeWebhook(
        await channel.createWebhook({ name, avatar: avatar_url ? await urlToDataUri(avatar_url) : undefined, reason }),
        reveal_url,
      );
    },
  });
