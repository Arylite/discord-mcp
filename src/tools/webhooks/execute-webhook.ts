import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { embedSchema, freeObject, guildIdField, snowflake, toApiEmbed } from "../../schemas.js";
import { defineTool, ToolError } from "../../tooling.js";
import { findWebhook } from "./shared.js";

export const executeWebhookTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "execute_webhook",
    title: "Send message through webhook",
    description:
      "Post a message through a webhook the bot owns, with a custom username and avatar. Useful for bridges and announcements.",
    access: "write",
    input: {
      guild_id: guildIdField,
      webhook_id: snowflake,
      content: z.string().max(2000).optional(),
      embeds: z.array(embedSchema).max(10).optional(),
      username: z.string().min(1).max(80).optional(),
      avatar_url: z.url().optional(),
      thread_id: snowflake.optional().describe("Post inside this thread of the webhook's channel."),
      thread_name: z
        .string()
        .min(1)
        .max(100)
        .optional()
        .describe("Forum or media channel webhooks only: create a new post with this title."),
      buttons: z
        .array(
          z.object({
            label: z.string().min(1).max(80),
            url: z.url(),
            emoji: z.string().optional().describe("Unicode emoji shown before the label."),
          }),
        )
        .max(25)
        .optional()
        .describe("Link buttons (5 per row, up to 5 rows). Work with any webhook."),
      components: z
        .array(freeObject)
        .max(5)
        .optional()
        .describe("Raw Discord action rows. Interactive buttons only work on webhooks owned by an application."),
    },
    handler: async ({
      guild_id,
      webhook_id,
      content,
      embeds,
      username,
      avatar_url,
      thread_id,
      thread_name,
      buttons,
      components,
    }) => {
      if (!content && !embeds?.length) throw new ToolError("Provide content or embeds.");
      if (buttons?.length && components?.length) throw new ToolError("Use buttons or components, not both.");
      const rows = buttons?.length
        ? Array.from({ length: Math.ceil(buttons.length / 5) }, (_, row) => ({
            type: 1,
            components: buttons.slice(row * 5, row * 5 + 5).map((button) => ({
              type: 2,
              style: 5,
              label: button.label,
              url: button.url,
              emoji: button.emoji ? { name: button.emoji } : undefined,
            })),
          }))
        : components;
      const webhook = await findWebhook(resolve.guild(guild_id), webhook_id);
      const message = await webhook.send({
        content,
        embeds: embeds?.map(toApiEmbed),
        username,
        avatarURL: avatar_url,
        threadId: thread_id,
        threadName: thread_name,
        components: rows as never,
        allowedMentions: { parse: ["users", "roles"] },
      });
      return { id: message.id, channel_id: message.channelId };
    },
  });
