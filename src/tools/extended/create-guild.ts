import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { defineTool } from "../../tooling.js";

export const createGuildTool = ({ client }: ToolContext) =>
  defineTool({
    name: "create_guild",
    title: "Create guild",
    description:
      "Create a new guild owned by the bot (only possible while the bot is in fewer than 10 guilds). Discord restricts creating servers from bots; expect a refusal unless the bot is still allowed to.",
    access: "write",
    input: { name: z.string().min(2).max(100) },
    handler: async ({ name }) => client.rest.post(Routes.guilds(), { body: { name } }),
  });
