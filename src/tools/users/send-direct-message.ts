import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { embedSchema, snowflake, toApiEmbed } from "../../schemas.js";
import { defineTool, ToolError } from "../../tooling.js";

export const sendDirectMessageTool = ({ client }: ToolContext) =>
  defineTool({
    name: "send_direct_message",
    title: "Send direct message",
    description:
      "Send a private message to a user. Fails if the user blocked the bot or disabled DMs from server members.",
    access: "write",
    input: {
      user_id: snowflake,
      content: z.string().max(2000).optional(),
      embeds: z.array(embedSchema).max(10).optional(),
    },
    handler: async ({ user_id, content, embeds }) => {
      if (!content && !embeds?.length) throw new ToolError("Provide content or embeds.");
      const user = await client.users.fetch(user_id);
      const message = await user.send({
        content,
        embeds: embeds?.map(toApiEmbed),
        allowedMentions: { parse: [] },
      });
      return { id: message.id, channel_id: message.channelId };
    },
  });
