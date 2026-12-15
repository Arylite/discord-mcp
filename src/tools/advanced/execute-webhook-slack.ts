import type { ToolContext } from "../../context.js";
import { freeObject, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { postPlatformWebhook } from "./shared.js";

export const executeWebhookSlackTool = ({ client }: ToolContext) =>
  defineTool({
    name: "execute_webhook_slack",
    title: "Post Slack-format payload to webhook",
    description:
      "Send a Slack incoming-webhook payload (text, attachments, blocks...) through a webhook the bot owns. Slack's channel, icon_emoji and mrkdwn fields are not supported by Discord.",
    access: "write",
    input: { webhook_id: snowflake, payload: freeObject, thread_id: snowflake.optional() },
    handler: async ({ webhook_id, payload, thread_id }) =>
      postPlatformWebhook(client, webhook_id, "slack", payload, thread_id),
  });
