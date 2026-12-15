/**
 * How long each read tool's result may be cached, and which writes leave the cache alone.
 *
 * Read tools use the configured default TTL unless listed in CACHE_POLICY:
 * - "none": the data changes too fast, or is too sensitive to staleness, to cache.
 * - a number: lifetime in seconds for data that practically never changes.
 */
export type CachePolicy = "none" | number;

const HOUR = 3600;

export const CACHE_POLICY: Readonly<Record<string, CachePolicy>> = {
  // Live conversation and activity.
  read_messages: "none",
  get_message: "none",
  search_messages: "none",
  search_guild_messages: "none",
  list_pinned_messages: "none",
  list_reaction_users: "none",
  get_poll_results: "none",
  list_poll_answer_voters: "none",
  get_audit_log: "none",
  list_voice_states: "none",
  get_voice_state: "none",
  get_webhook_message: "none",
  list_lobby_messages: "none",
  get_lobby: "none",
  // Counters that move with every join or purchase.
  list_invites: "none",
  list_channel_invites: "none",
  get_invite: "none",
  list_event_subscribers: "none",
  list_entitlements: "none",
  get_entitlement: "none",
  list_sku_subscriptions: "none",
  get_sku_subscription: "none",
  get_invite_target_users: "none",
  get_invite_target_users_job_status: "none",
  // Escape hatch and meta tools that must reflect the present moment.
  discord_api_get: "none",
  get_bot_info: "none",
  get_cache_stats: "none",
  get_server_stats: "none",
  clear_cache: "none",
  list_toolsets: "none",
  enable_toolsets: "none",
  get_gateway_info: "none",
  // Reference data that Discord changes rarely.
  list_voice_regions: HOUR,
  list_sticker_packs: HOUR,
  get_sticker_pack: HOUR,
  get_sticker: HOUR,
  list_default_soundboard_sounds: HOUR,
  get_gateway_url: HOUR,
  get_template: 300,
  get_guild_preview: 300,
};

/**
 * Writes that cannot change anything a cached read returns (messages, reactions, presence, DMs...).
 * Every other write or destructive tool clears the cache when it finishes.
 */
const WRITES_KEEPING_CACHE: ReadonlySet<string> = new Set([
  "send_message",
  "edit_message",
  "delete_message",
  "bulk_delete_messages",
  "purge_user_messages",
  "add_reaction",
  "remove_reaction",
  "clear_reactions",
  "pin_message",
  "unpin_message",
  "crosspost_message",
  "send_typing",
  "create_poll",
  "end_poll",
  "send_direct_message",
  "create_dm_channel",
  "set_bot_presence",
  "execute_webhook",
  "execute_webhook_slack",
  "execute_webhook_github",
  "edit_webhook_message",
  "delete_webhook_message",
  "play_soundboard_sound",
  "send_lobby_message",
  "set_lobby_message_moderation_metadata",
  "consume_entitlement",
]);

/** Seconds a result may be cached; 0 means do not cache. */
export function cacheTtlSeconds(toolName: string, defaultTtlSeconds: number): number {
  const policy = CACHE_POLICY[toolName];
  if (policy === "none") return 0;
  if (policy === undefined) return defaultTtlSeconds;
  return defaultTtlSeconds === 0 ? 0 : policy;
}

export function invalidatesCache(writeToolName: string): boolean {
  return !WRITES_KEEPING_CACHE.has(writeToolName);
}

/** Tool names referenced by the policy tables, so a test can catch typos and renamed tools. */
export function policyToolNames(): string[] {
  return [...Object.keys(CACHE_POLICY), ...WRITES_KEEPING_CACHE];
}
