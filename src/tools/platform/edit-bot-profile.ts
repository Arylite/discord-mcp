import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { urlToDataUri } from "../../media.js";
import { defineTool } from "../../tooling.js";

export const editBotProfileTool = ({ client }: ToolContext) =>
  defineTool({
    name: "edit_bot_profile",
    title: "Edit bot profile",
    description:
      "Change the bot account's username, avatar or banner (images by URL). Username changes are rate limited.",
    access: "write",
    input: {
      username: z.string().min(2).max(32).optional(),
      avatar_url: z.url().optional(),
      banner_url: z.url().optional(),
    },
    handler: async ({ username, avatar_url, banner_url }) =>
      client.rest.patch(Routes.user("@me"), {
        body: {
          username,
          avatar: avatar_url ? await urlToDataUri(avatar_url) : undefined,
          banner: banner_url ? await urlToDataUri(banner_url) : undefined,
        },
      }),
  });
