import type { ToolContext } from "../../context.js";
import { guildIdField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { serializeWebhook } from "./shared.js";

export const listWebhooksTool = ({ resolve }: ToolContext) =>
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
  });
