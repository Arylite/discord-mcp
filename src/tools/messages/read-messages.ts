import { MessageType } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { channelRef, snowflake } from "../../schemas.js";
import { serializeMessage } from "../../serializers.js";
import { defineTool } from "../../tooling.js";
import { messageTypeName } from "./shared.js";

export const readMessagesTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "read_messages",
    title: "Read messages",
    description:
      "Read recent messages of a channel, returned oldest first. Page with before/after (message ids). Message content requires the MessageContent intent.",
    access: "read",
    untrusted: true,
    input: {
      channel_id: channelRef,
      limit: z.number().int().min(1).max(100).default(25),
      before: snowflake.optional(),
      after: snowflake.optional(),
      around: snowflake.optional(),
      include: z
        .enum(["all", "user", "system"])
        .default("all")
        .describe("user = only messages people wrote (default and reply types); system = pins, joins, boosts..."),
      types: z
        .array(messageTypeName)
        .optional()
        .describe("Only these message types, by name (e.g. Default, Reply, ChannelPinnedMessage, UserJoin)."),
    },
    handler: async ({ channel_id, limit, before, after, around, include, types }) => {
      const channel = await resolve.messageChannel(channel_id);
      const messages = await channel.messages.fetch({ limit, before, after, around });
      return [...messages.values()]
        .filter((message) => include === "all" || (include === "system") === message.system)
        .filter((message) => !types || types.includes(MessageType[message.type] ?? ""))
        .sort((a, b) => a.createdTimestamp - b.createdTimestamp)
        .map(serializeMessage);
    },
  });
