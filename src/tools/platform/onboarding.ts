import { type Guild, SnowflakeUtil } from "discord.js";
import { z } from "zod";
import { snowflake } from "../../schemas.js";
import { resolveEmoji } from "../emojis/resolve-emoji.js";

export const onboardingOption = z.object({
  title: z.string().min(1).max(50),
  description: z.string().max(100).optional(),
  channel_ids: z.array(snowflake).max(25).optional().describe("Channels members who pick this option can see."),
  role_ids: z.array(snowflake).max(25).optional().describe("Roles given to members who pick this option."),
  emoji: z.string().optional().describe("Unicode emoji, custom emoji id, or the name of a custom emoji of the server."),
});

export const onboardingPrompt = z.object({
  id: snowflake.optional().describe("Existing prompt id to keep; leave out for a new prompt (an id is generated)."),
  title: z.string().min(1).max(100),
  type: z.enum(["multiple_choice", "dropdown"]).default("multiple_choice"),
  single_select: z.boolean().default(false),
  required: z.boolean().default(false),
  in_onboarding: z.boolean().default(true).describe("Show during onboarding (otherwise only in Channels & Roles)."),
  options: z.array(onboardingOption).min(1).max(50),
});

export type OnboardingPromptInput = z.infer<typeof onboardingPrompt>;

/** Builds the API payload for onboarding prompts, generating the ids Discord requires. */
export function buildOnboardingPrompts(guild: Guild, prompts: readonly OnboardingPromptInput[]) {
  return prompts.map((prompt) => ({
    id: prompt.id ?? SnowflakeUtil.generate().toString(),
    title: prompt.title,
    type: prompt.type === "multiple_choice" ? 0 : 1,
    single_select: prompt.single_select,
    required: prompt.required,
    in_onboarding: prompt.in_onboarding,
    options: prompt.options.map((option) => ({
      id: SnowflakeUtil.generate().toString(),
      title: option.title,
      description: option.description ?? null,
      channel_ids: option.channel_ids ?? [],
      role_ids: option.role_ids ?? [],
      ...(option.emoji ? resolveEmoji(guild, option.emoji) : {}),
    })),
  }));
}
