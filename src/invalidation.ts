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
  Events.GuildMemberAdd,
  Events.GuildMemberRemove,
  Events.GuildMemberUpdate,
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

/** Clears the cache whenever Discord tells us something changed, including changes made by other people. */
export function invalidateOnChanges(client: Client, cache: ResultCache): void {
  for (const event of CHANGE_EVENTS) {
    client.on(event, () => cache.clear());
  }
}
