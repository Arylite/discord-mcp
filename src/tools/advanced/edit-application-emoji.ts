import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { prepare } from "./shared.js";

export const editApplicationEmojiTool = (ctx: ToolContext) => {
  const { client } = ctx;
  const { applicationId } = prepare(ctx);
  return defineTool({
    name: "edit_application_emoji",
    title: "Rename application emoji",
    description: "Rename an application-owned emoji.",
    access: "write",
    input: { emoji_id: snowflake, name: z.string().min(2).max(32).regex(/^\w+$/) },
    handler: async ({ emoji_id, name }) =>
      client.rest.patch(Routes.applicationEmoji(applicationId, emoji_id), { body: { name } }),
  });
};
