import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { downloadPublicFile } from "../../media.js";
import { channelRef, embedSchema, snowflake, toApiEmbed } from "../../schemas.js";
import { serializeMessage } from "../../serializers.js";
import { defineTool, ToolError } from "../../tooling.js";

export const sendMessageTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "send_message",
    title: "Send message",
    description:
      "Send a message to a channel, optionally as a reply, with embeds or file attachments (by URL). @everyone and @here are blocked unless allow_everyone_mention is true.",
    access: "write",
    input: {
      channel_id: channelRef,
      content: z.string().max(2000).optional(),
      embeds: z.array(embedSchema).max(10).optional(),
      file_urls: z.array(z.url()).max(10).optional().describe("Public URLs to attach as files."),
      reply_to_message_id: snowflake.optional(),
      allow_everyone_mention: z.boolean().default(false),
      silent: z.boolean().default(false).describe("Send without notifying anyone."),
      suppress_embeds: z.boolean().default(false).describe("Do not unfurl links in the message."),
    },
    handler: async ({
      channel_id,
      content,
      embeds,
      file_urls,
      reply_to_message_id,
      allow_everyone_mention,
      silent,
      suppress_embeds,
    }) => {
      if (!content && !embeds?.length && !file_urls?.length) {
        throw new ToolError("Provide at least one of content, embeds or file_urls.");
      }
      const channel = await resolve.messageChannel(channel_id);
      const message = await channel.send({
        content,
        embeds: embeds?.map(toApiEmbed),
        files: file_urls ? await Promise.all(file_urls.map(downloadAsAttachment)) : undefined,
        reply: reply_to_message_id ? { messageReference: reply_to_message_id } : undefined,
        flags: [
          ...(silent ? ["SuppressNotifications" as const] : []),
          ...(suppress_embeds ? ["SuppressEmbeds" as const] : []),
        ],
        allowedMentions: { parse: allow_everyone_mention ? ["users", "roles", "everyone"] : ["users", "roles"] },
      });
      return serializeMessage(message);
    },
  });

async function downloadAsAttachment(url: string) {
  const { bytes, name } = await downloadPublicFile(url);
  return { attachment: bytes, name };
}
