import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { urlToDataUri } from "../../media.js";
import { defineTool } from "../../tooling.js";
import { prepare } from "./shared.js";

export const createApplicationEmojiTool = (ctx: ToolContext) => {
  const { client } = ctx;
  const { applicationId } = prepare(ctx);
  return defineTool({
    name: "create_application_emoji",
    title: "Create application emoji",
    description: "Create an application-owned emoji from an image URL.",
    access: "write",
    input: { name: z.string().min(2).max(32).regex(/^\w+$/), image_url: z.url() },
    handler: async ({ name, image_url }) =>
      client.rest.post(Routes.applicationEmojis(applicationId), {
        body: { name, image: await urlToDataUri(image_url) },
      }),
  });
};
