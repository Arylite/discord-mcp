import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { freeObject, guildIdField, reasonField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { buildOnboardingPrompts, onboardingPrompt } from "./onboarding.js";

export const editGuildOnboardingTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "edit_guild_onboarding",
    title: "Edit onboarding",
    description:
      "Edit the onboarding of a community guild. prompts, when given, replaces all prompts: ids are generated for you, and each option can name an emoji (unicode, custom emoji id, or the name of one of the server's emojis). Read the current setup with get_guild_onboarding first to keep existing prompt ids.",
    access: "write",
    input: {
      guild_id: guildIdField,
      enabled: z.boolean().optional(),
      default_channel_ids: z.array(snowflake).optional(),
      mode: z
        .union([z.literal(0), z.literal(1)])
        .optional()
        .describe("0 = default, 1 = advanced."),
      prompts: z.array(onboardingPrompt).max(15).optional(),
      raw_prompts: z.array(freeObject).optional().describe("Discord prompt objects, sent as they are."),
      reason: reasonField,
    },
    handler: async ({ guild_id, reason, prompts, raw_prompts, ...body }) => {
      const guild = resolve.guild(guild_id);
      return client.rest.put(Routes.guildOnboarding(guild.id), {
        body: { ...body, prompts: prompts ? buildOnboardingPrompts(guild, prompts) : raw_prompts },
        reason,
      });
    },
  });
