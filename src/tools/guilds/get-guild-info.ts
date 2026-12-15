import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { serializeGuild } from "../../serializers.js";
import { defineTool } from "../../tooling.js";

export const getGuildInfoTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "get_guild_info",
    title: "Get guild info",
    description: "Get details about a guild: owner, member count, counts of channels and roles.",
    access: "read",
    untrusted: true,
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => {
      const guild = resolve.guild(guild_id);
      return {
        ...serializeGuild(guild),
        channel_count: guild.channels.cache.size,
        role_count: guild.roles.cache.size,
        premium_tier: guild.premiumTier,
        verification_level: guild.verificationLevel,
        preferred_locale: guild.preferredLocale,
        features: guild.features,
      };
    },
  });
