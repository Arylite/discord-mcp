import {
  ChannelType,
  type Client,
  type Guild,
  type GuildBasedChannel,
  GuildDefaultMessageNotifications,
  GuildExplicitContentFilter,
  GuildFeature,
  GuildVerificationLevel,
  PermissionFlagsBits,
  Routes,
} from "discord.js";
import type { Resolvers } from "../../resolvers.js";
import { ToolError } from "../../tooling.js";
import { isMutableFeature, VERIFICATION_ORDER } from "./shared.js";

export interface CommunityChannels {
  rules: GuildBasedChannel | undefined;
  updates: GuildBasedChannel | undefined;
}

export interface CommunityOptions {
  create_missing_channels: boolean;
  rules_channel_name: string;
  updates_channel_name: string;
  reason?: string | undefined;
}

/** Looks up the channels the caller named, and checks they can serve as rules and updates channels. */
export async function resolveTextChannels(
  resolve: Resolvers,
  guild: Guild,
  rulesRef: string | undefined,
  updatesRef: string | undefined,
): Promise<CommunityChannels> {
  const rules = rulesRef ? await resolve.channel(rulesRef, guild.id) : undefined;
  const updates = updatesRef ? await resolve.channel(updatesRef, guild.id) : undefined;
  for (const channel of [rules, updates]) {
    if (channel && channel.type !== ChannelType.GuildText) {
      throw new ToolError(
        `#${channel.name} is not a text channel. Community needs text channels for rules and updates.`,
      );
    }
  }
  return { rules, updates };
}

/** What enabling community mode would do, as shown by dry_run and echoed after a real run. */
export function describePlan(guild: Guild, channels: CommunityChannels, options: CommunityOptions) {
  const describe = (existing: GuildBasedChannel | undefined, create: string) =>
    existing ? `existing #${existing.name}` : options.create_missing_channels ? create : "MISSING";
  return {
    rules_channel: describe(channels.rules, `create #${options.rules_channel_name}`),
    updates_channel: describe(channels.updates, `create private #${options.updates_channel_name}`),
    verification_level: GuildVerificationLevel[minimumVerification(guild)],
    explicit_content_filter: "AllMembers",
  };
}

function minimumVerification(guild: Guild): GuildVerificationLevel {
  return VERIFICATION_ORDER.indexOf(guild.verificationLevel) >= 1
    ? guild.verificationLevel
    : GuildVerificationLevel.Low;
}

/** Creates the missing channels, turns the feature on, and removes the new channels again if that fails. */
export async function enableCommunity(
  client: Client<true>,
  guild: Guild,
  channels: CommunityChannels,
  plan: ReturnType<typeof describePlan>,
  options: CommunityOptions,
) {
  if (!channels.rules && !options.create_missing_channels) {
    throw new ToolError("No rules channel given and create_missing_channels is false.");
  }
  if (!channels.updates && !options.create_missing_channels) {
    throw new ToolError("No updates channel given and create_missing_channels is false.");
  }

  const created: string[] = [];
  try {
    const rules = channels.rules ?? (await createRulesChannel(guild, options));
    if (!channels.rules) created.push(rules.id);
    const updates = channels.updates ?? (await createUpdatesChannel(guild, options));
    if (!channels.updates) created.push(updates.id);

    await client.rest.patch(Routes.guild(guild.id), {
      body: {
        features: [...new Set([...guild.features.filter(isMutableFeature), GuildFeature.Community])],
        rules_channel_id: rules.id,
        public_updates_channel_id: updates.id,
        verification_level: minimumVerification(guild),
        explicit_content_filter: GuildExplicitContentFilter.AllMembers,
        default_message_notifications:
          guild.defaultMessageNotifications ?? GuildDefaultMessageNotifications.OnlyMentions,
      },
      reason: options.reason,
    });
    return { enabled: true, applied: plan, rules_channel_id: rules.id, updates_channel_id: updates.id };
  } catch (error) {
    let removed = 0;
    for (const id of created) {
      removed += await guild.channels.delete(id, options.reason).then(
        () => 1,
        () => 0,
      );
    }
    const message = error instanceof Error ? error.message : String(error);
    throw new ToolError(
      `Community mode was NOT enabled: ${message}. Removed ${removed} of ${created.length} channels created for it.`,
    );
  }
}

function createRulesChannel(guild: Guild, options: CommunityOptions) {
  return guild.channels.create({
    name: options.rules_channel_name,
    type: ChannelType.GuildText,
    permissionOverwrites: [{ id: guild.id, deny: [PermissionFlagsBits.SendMessages] }],
    reason: options.reason,
  });
}

function createUpdatesChannel(guild: Guild, options: CommunityOptions) {
  const me = guild.members.me;
  return guild.channels.create({
    name: options.updates_channel_name,
    type: ChannelType.GuildText,
    permissionOverwrites: [
      { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] },
      ...(me ? [{ id: me.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] }] : []),
    ],
    reason: options.reason,
  });
}
