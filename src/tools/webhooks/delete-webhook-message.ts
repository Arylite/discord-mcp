import type { ToolContext } from "../../context.js";
import { guildIdField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { findWebhook } from "./shared.js";

export const deleteWebhookMessageTool = ({ resolve }: ToolContext) =>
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
  });
