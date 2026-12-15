import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const getWebhookTool = ({ client }: ToolContext) =>
  defineTool({
    name: "get_webhook",
    title: "Get webhook",
    description: "Get one webhook by id (the token is never returned).",
    access: "read",
    input: { webhook_id: snowflake },
    handler: async ({ webhook_id }) => {
      const webhook = await client.fetchWebhook(webhook_id);
      return { id: webhook.id, name: webhook.name, channel_id: webhook.channelId, guild_id: webhook.guildId };
    },
  });
