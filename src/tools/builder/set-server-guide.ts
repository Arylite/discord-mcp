import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { channelRef, guildIdField, reasonField } from "../../schemas.js";
import { defineTool, ToolError } from "../../tooling.js";
import { resolveEmoji } from "../emojis/resolve-emoji.js";
import { hasCommunity } from "../guilds/has-community.js";
import { buildOnboardingPrompts, onboardingPrompt } from "../platform/onboarding.js";

export const setServerGuideTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "set_server_guide",
    title: "Set welcome screen and onboarding",
    description:
      "Configure the welcome screen and the onboarding in one call (both need the Community feature). Onboarding prompt and option ids are generated for you, and emojis can be given as unicode, a custom emoji id, or the name of a custom emoji. Channels can be given by id or name. Leave a part out to keep it unchanged.",
    access: "write",
    input: {
      guild_id: guildIdField,
      welcome_screen: z
        .object({
          enabled: z.boolean().optional(),
          description: z.string().max(140).optional(),
          channels: z
            .array(
              z.object({ channel: channelRef, description: z.string().min(1).max(50), emoji: z.string().optional() }),
            )
            .max(5)
            .optional(),
        })
        .optional(),
      onboarding: z
        .object({
          enabled: z.boolean().optional(),
          mode: z
            .union([z.literal(0), z.literal(1)])
            .optional()
            .describe("0 = default, 1 = advanced."),
          default_channels: z.array(channelRef).optional(),
          prompts: z.array(onboardingPrompt).max(15).optional(),
        })
        .optional(),
      reason: reasonField,
    },
    handler: async ({ guild_id, welcome_screen, onboarding, reason }) => {
      const guild = resolve.guild(guild_id);
      if (!hasCommunity(guild)) {
        throw new ToolError(
          "The welcome screen and onboarding need the Community feature. Use enable_community_mode first. Nothing was changed.",
        );
      }
      const result: Record<string, unknown> = {};
      if (welcome_screen) {
        const channels = welcome_screen.channels
          ? await Promise.all(
              welcome_screen.channels.map(async (entry) => {
                const channel = await resolve.channel(entry.channel, guild.id);
                const emoji = entry.emoji ? resolveEmoji(guild, entry.emoji) : {};
                return {
                  channel_id: channel.id,
                  description: entry.description,
                  emoji_id: emoji.emoji_id ?? null,
                  emoji_name: emoji.emoji_name ?? null,
                };
              }),
            )
          : undefined;
        result.welcome_screen = await client.rest.patch(Routes.guildWelcomeScreen(guild.id), {
          body: {
            enabled: welcome_screen.enabled,
            description: welcome_screen.description,
            welcome_channels: channels,
          },
          reason,
        });
      }
      if (onboarding) {
        const defaults = onboarding.default_channels
          ? await Promise.all(onboarding.default_channels.map(async (ref) => (await resolve.channel(ref, guild.id)).id))
          : undefined;
        result.onboarding = await client.rest.put(Routes.guildOnboarding(guild.id), {
          body: {
            enabled: onboarding.enabled,
            mode: onboarding.mode,
            default_channel_ids: defaults,
            prompts: onboarding.prompts ? buildOnboardingPrompts(guild, onboarding.prompts) : undefined,
          },
          reason,
        });
      }
      return result;
    },
  });
