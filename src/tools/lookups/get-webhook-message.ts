import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const getWebhookMessageTool = ({ client }: ToolContext) =>
  defineTool({
    name: "get_webhook_message",
    title: "Get webhook message",
    description: "Read a message posted through a webhook the bot owns.",
    access: "read",
    untrusted: true,
    input: { webhook_id: snowflake, message_id: snowflake, thread_id: snowflake.optional() },
    handler: async ({ webhook_id, message_id, thread_id }) => {
      const webhook = await client.fetchWebhook(webhook_id);
      const message = await webhook.fetchMessage(message_id, { threadId: thread_id });
      return { id: message.id, channel_id: message.channelId, content: message.content };
    },
  });
