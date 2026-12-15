import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { findWebhook } from "./shared.js";

export const deleteWebhookTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "delete_webhook",
    title: "Delete webhook",
    description: "Permanently delete a webhook.",
    access: "destructive",
    input: { guild_id: guildIdField, webhook_id: snowflake, reason: reasonField },
    handler: async ({ guild_id, webhook_id, reason }) => {
      const webhook = await findWebhook(resolve.guild(guild_id), webhook_id);
      await webhook.delete(reason);
      return `Deleted webhook ${webhook_id}.`;
    },
  });
