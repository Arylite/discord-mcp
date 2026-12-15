import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { urlToDataUri } from "../../media.js";
import { defineTool } from "../../tooling.js";

export const createGuildFromTemplateTool = ({ client }: ToolContext) =>
  defineTool({
    name: "create_guild_from_template",
    title: "Create guild from template",
    description:
      "Create a new guild owned by the bot from a template code (only while the bot is in fewer than 10 guilds). Discord restricts creating servers from bots; expect a refusal unless the bot is still allowed to.",
    access: "write",
    input: { code: z.string().min(1), name: z.string().min(2).max(100), icon_url: z.url().optional() },
    handler: async ({ code, name, icon_url }) =>
      client.rest.post(Routes.template(code), {
        body: { name, icon: icon_url ? await urlToDataUri(icon_url) : undefined },
      }),
  });
