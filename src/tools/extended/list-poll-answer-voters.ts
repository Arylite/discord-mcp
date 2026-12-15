import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { queryOf } from "./shared.js";

export const listPollAnswerVotersTool = ({ client }: ToolContext) =>
  defineTool({
    name: "list_poll_answer_voters",
    title: "List poll answer voters",
    description: "List the users who voted for one answer of a poll (answer ids come from get_poll_results).",
    access: "read",
    input: {
      channel_id: snowflake,
      message_id: snowflake,
      answer_id: z.number().int().min(1),
      limit: z.number().int().min(1).max(100).default(25),
    },
    handler: async ({ channel_id, message_id, answer_id, limit }) =>
      client.rest.get(Routes.pollAnswerVoters(channel_id, message_id, answer_id), { query: queryOf({ limit }) }),
  });
