import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { channelRef, embedSchema, snowflake, toApiEmbed } from "../../schemas.js";
import { serializeMessage } from "../../serializers.js";
import { defineTool, ToolError } from "../../tooling.js";
import { fetchMessage } from "./shared.js";

export const editMessageTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "edit_message",
    title: "Edit message",
    description: "Edit a message previously sent by the bot.",
    access: "write",
    input: {
      channel_id: channelRef,
      message_id: snowflake,
      content: z.string().max(2000).optional(),
      embeds: z.array(embedSchema).max(10).optional(),
    },
    handler: async ({ channel_id, message_id, content, embeds }) => {
      const message = await fetchMessage(await resolve.messageChannel(channel_id), message_id);
      if (message.author.id !== client.user.id) {
        throw new ToolError("The bot can only edit its own messages.");
      }
      return serializeMessage(await message.edit({ content, embeds: embeds?.map(toApiEmbed) }));
    },
  });
