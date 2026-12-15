import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { freeObject, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { postPlatformWebhook } from "./shared.js";

export const executeWebhookGithubTool = ({ client }: ToolContext) =>
  defineTool({
    name: "execute_webhook_github",
    title: "Post GitHub-format payload to webhook",
    description:
      "Send a GitHub webhook event payload through a webhook the bot owns, so Discord renders it like GitHub's own integration. Pass the event name as github_event.",
    access: "write",
    input: {
      webhook_id: snowflake,
      github_event: z.string().min(1).describe("Value of the X-GitHub-Event header, e.g. push or issues."),
      payload: freeObject,
      thread_id: snowflake.optional(),
    },
    handler: async ({ webhook_id, github_event, payload, thread_id }) =>
      postPlatformWebhook(client, webhook_id, "github", payload, thread_id, { "X-GitHub-Event": github_event }),
  });
