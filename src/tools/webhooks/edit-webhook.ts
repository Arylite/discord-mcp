import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { urlToDataUri } from "../../media.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { findWebhook, serializeWebhook } from "./shared.js";

export const editWebhookTool = ({ resolve }: ToolContext) =>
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
      return serializeWebhook(
        await webhook.edit({
          name,
          avatar: avatar_url ? await urlToDataUri(avatar_url) : undefined,
          channel: channel_id,
          reason,
        }),
      );
    },
  });
