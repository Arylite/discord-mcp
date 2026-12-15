import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { prepare } from "./shared.js";

export const deleteApplicationEmojiTool = (ctx: ToolContext) => {
  const { client } = ctx;
  const { applicationId } = prepare(ctx);
  return defineTool({
    name: "delete_application_emoji",
    title: "Delete application emoji",
    description: "Delete an application-owned emoji.",
    access: "destructive",
    input: { emoji_id: snowflake },
    handler: async ({ emoji_id }) => {
      await client.rest.delete(Routes.applicationEmoji(applicationId, emoji_id));
      return `Deleted application emoji ${emoji_id}.`;
    },
  });
};
