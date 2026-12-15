import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { channelRef, guildIdField, reasonField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { hasCommunity } from "../guilds/has-community.js";
import { describePlan, enableCommunity, resolveTextChannels } from "./community.js";

export const enableCommunityModeTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "enable_community_mode",
    title: "Enable community mode",
    description:
      "Turn on the Community feature, which unlocks announcement channels, forums, stages, onboarding and the welcome screen. Discord requires a rules channel, a moderator updates channel, a verification level of at least low and the explicit content filter on all members. Pass existing channels (id or name), or let the tool create missing ones. With dry_run it only reports what is missing and what it would change.",
    access: "write",
    input: {
      guild_id: guildIdField,
      rules_channel: channelRef.optional().describe("Existing text channel used for the rules."),
      updates_channel: channelRef.optional().describe("Existing text channel for Discord's community updates."),
      create_missing_channels: z
        .boolean()
        .default(true)
        .describe("Create the rules and updates channels if not given."),
      rules_channel_name: z.string().min(1).max(100).default("rules"),
      updates_channel_name: z.string().min(1).max(100).default("moderator-only"),
      dry_run: z.boolean().default(false),
      reason: reasonField,
    },
    handler: async (args) => {
      const guild = resolve.guild(args.guild_id);
      if (hasCommunity(guild)) return { already_enabled: true, features: guild.features };

      const { rules, updates } = await resolveTextChannels(resolve, guild, args.rules_channel, args.updates_channel);
      const plan = describePlan(guild, { rules, updates }, args);
      if (args.dry_run) return { dry_run: true, would_apply: plan };
      return enableCommunity(client, guild, { rules, updates }, plan, args);
    },
  });
