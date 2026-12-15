import type { ToolContext } from "../../context.js";
import { channelRef, snowflake } from "../../schemas.js";
import { defineTool, ToolError } from "../../tooling.js";
import { fetchMessage } from "./shared.js";

export const getPollResultsTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "get_poll_results",
    title: "Get poll results",
    description: "Read the current vote counts of a poll message.",
    access: "read",
    input: { channel_id: channelRef, message_id: snowflake },
    handler: async ({ channel_id, message_id }) => {
      const message = await fetchMessage(await resolve.messageChannel(channel_id), message_id);
      if (!message.poll) throw new ToolError(`Message ${message_id} is not a poll.`);
      return {
        question: message.poll.question.text,
        finalized: message.poll.resultsFinalized,
        expires_at: message.poll.expiresAt?.toISOString() ?? null,
        answers: message.poll.answers.map((answer) => ({ id: answer.id, text: answer.text, votes: answer.voteCount })),
      };
    },
  });
