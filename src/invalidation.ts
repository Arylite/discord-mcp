import { type Client, Events } from "discord.js";
import type { ResultCache } from "./cache.js";

/**
 * Gateway events that change what the read tools return. Message traffic is left out on purpose:
 * tools that read messages are not cached.
 */
const CHANGE_EVENTS = [
  Events.GuildUpdate,
  Events.ChannelCreate,
  Events.ChannelUpdate,
  Events.ChannelDelete,
  Events.ThreadCreate,
  Events.ThreadUpdate,
  Events.ThreadDelete,
  Events.ThreadMembersUpdate,
  Events.GuildRoleCreate,
  Events.GuildRoleUpdate,
  Events.GuildRoleDelete,
  Events.GuildEmojiCreate,
  Events.GuildEmojiUpdate,
  Events.GuildEmojiDelete,
  Events.GuildStickerCreate,
  Events.GuildStickerUpdate,
  Events.GuildStickerDelete,
  Events.GuildBanAdd,
  Events.GuildBanRemove,
  Events.GuildScheduledEventCreate,
  Events.GuildScheduledEventUpdate,
  Events.GuildScheduledEventDelete,
  Events.WebhooksUpdate,
  Events.AutoModerationRuleCreate,
  Events.AutoModerationRuleUpdate,
  Events.AutoModerationRuleDelete,
  Events.StageInstanceCreate,
  Events.StageInstanceUpdate,
  Events.StageInstanceDelete,
  Events.GuildIntegrationsUpdate,
] as const;

/**
 * Member joins, leaves and updates are frequent on a busy server, so they only drop the reads that depend on
 * members; everything else stays cached.
 */
const MEMBER_EVENTS = [Events.GuildMemberAdd, Events.GuildMemberRemove, Events.GuildMemberUpdate] as const;

export const MEMBER_DEPENDENT_TOOLS: ReadonlySet<string> = new Set([
  "list_members",
  "search_members",
  "get_member",
  "list_role_members",
  "get_member_permissions",
  "get_channel_permissions_for_member",
  "get_guild_permissions_for_member",
  "get_role_member_counts",
  "get_server_health",
  "get_guild_info",
  "list_roles",
  "list_channel_permissions",
  "list_thread_members",
  "get_thread_member",
]);

/** Clears the cache whenever Discord tells us something changed, including changes made by other people. */
export function invalidateOnChanges(client: Client, cache: ResultCache): void {
  for (const event of CHANGE_EVENTS) {
    client.on(event, () => cache.clear());
  }
  for (const event of MEMBER_EVENTS) {
    client.on(event, () => cache.clearTools(MEMBER_DEPENDENT_TOOLS));
  }
}
