import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { defineTool } from "../../tooling.js";
import { prepare } from "./shared.js";

export const listApplicationEmojisTool = (ctx: ToolContext) => {
  const { client } = ctx;
  const { applicationId } = prepare(ctx);
  return defineTool({
    name: "list_application_emojis",
    title: "List application emojis",
    description: "List the emojis owned by the application (usable in any guild).",
    access: "read",
    input: {},
    handler: async () => client.rest.get(Routes.applicationEmojis(applicationId)),
  });
};
