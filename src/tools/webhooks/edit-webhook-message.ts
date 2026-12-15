import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { embedSchema, guildIdField, snowflake, toApiEmbed } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { findWebhook } from "./shared.js";

export const editWebhookMessageTool = ({ resolve }: ToolContext) =>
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
  });
