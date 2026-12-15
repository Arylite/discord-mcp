import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { channelRef } from "../../schemas.js";
import { serializeMessage } from "../../serializers.js";
import { defineTool } from "../../tooling.js";

export const createPollTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "create_poll",
    title: "Create poll",
    description: "Send a poll to a channel.",
    access: "write",
    input: {
      channel_id: channelRef,
      question: z.string().min(1).max(300),
      answers: z.array(z.string().min(1).max(55)).min(2).max(10),
      duration_hours: z.number().int().min(1).max(768).default(24),
      allow_multiselect: z.boolean().default(false),
    },
    handler: async ({ channel_id, question, answers, duration_hours, allow_multiselect }) => {
      const channel = await resolve.messageChannel(channel_id);
      const message = await channel.send({
        poll: {
          question: { text: question },
          answers: answers.map((text) => ({ text })),
          duration: duration_hours,
          allowMultiselect: allow_multiselect,
        },
      });
      return serializeMessage(message);
    },
  });
