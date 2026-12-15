import type { ToolFactory } from "../../context.js";
import { createWebhookTool } from "./create-webhook.js";
import { deleteWebhookTool } from "./delete-webhook.js";
import { deleteWebhookMessageTool } from "./delete-webhook-message.js";
import { editWebhookTool } from "./edit-webhook.js";
import { editWebhookMessageTool } from "./edit-webhook-message.js";
import { executeWebhookTool } from "./execute-webhook.js";
import { listWebhooksTool } from "./list-webhooks.js";

export const webhookTools: ToolFactory = (context) => [
  listWebhooksTool(context),
  createWebhookTool(context),
  editWebhookTool(context),
  deleteWebhookTool(context),
  executeWebhookTool(context),
  editWebhookMessageTool(context),
  deleteWebhookMessageTool(context),
];
