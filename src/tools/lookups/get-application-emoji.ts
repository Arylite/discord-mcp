import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { prepare } from "./shared.js";

export const getApplicationEmojiTool = (ctx: ToolContext) => {
  const { client } = ctx;
  const { applicationId } = prepare(ctx);
  return defineTool({
    name: "get_application_emoji",
    title: "Get application emoji",
    description: "Get one application-owned emoji by id.",
    access: "read",
    input: { emoji_id: snowflake },
    handler: async ({ emoji_id }) => client.rest.get(Routes.applicationEmoji(applicationId, emoji_id)),
  });
};
