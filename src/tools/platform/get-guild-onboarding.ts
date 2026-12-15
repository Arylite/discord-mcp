import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const getGuildOnboardingTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "get_guild_onboarding",
    title: "Get onboarding",
    description: "Read the onboarding configuration (prompts, default channels) of a community guild.",
    access: "read",
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => client.rest.get(Routes.guildOnboarding(resolve.guild(guild_id).id)),
  });
