# Limits and errors

## Documented limits

From the Discord Developer Documentation (channel, guild, permissions and auto-moderation resources). Numbers not on that list are deliberately absent: Discord enforces other caps (channels per guild, roles per guild, emojis per boost tier, pins per channel, webhooks, invites) that vary and that the checked pages do not state. When a create call is rejected for a limit, report the exact error instead of guessing the number.

| Item | Limit |
| --- | --- |
| Guild name | 2-100 characters |
| Channel or thread name | 1-100 characters |
| Channel topic | 0-1024 characters; 0-4096 for forum and media channels |
| Channels per category | 50 |
| Slowmode (`rate_limit_per_user`) | 0-21600 seconds |
| Voice `user_limit` | up to 99 (voice), 10000 (stage) |
| Voice bitrate | min 8000; max 96000 (128000 / 256000 / 384000 with boosts) |
| Forum tags per forum / per post / name | 20 / 5 / 20 characters |
| Invite `max_age` / `max_uses` | 0-604800 seconds / 0-100 |
| Thread auto-archive | 60, 1440, 4320 or 10080 minutes |
| Role name | up to 100 characters |
| Bulk ban | up to 200 users per call |
| Welcome screen channels | up to 5 |
| AutoMod rules | keyword 6; spam, mention spam, keyword preset, member profile 1 each |
| AutoMod keyword filter | 1000 entries of 60 characters |
| AutoMod regex patterns | 10 entries of 260 characters |
| AutoMod exemptions | 20 roles, 50 channels |
| AutoMod timeout action | up to 2419200 seconds (4 weeks) |
| Member timeout | up to 28 days |

Threads do not count against the guild's channel limit.

## Rate limits

- Global: up to 50 requests per second per bot.
- Per route: buckets keyed by the top-level resource (channel id, guild id, webhook id). A busy channel does not slow routes of another channel.
- A breach returns HTTP 429 with `retry_after` (seconds). The Discord client library used by this server waits and retries automatically; if calls feel slow, a bucket is full. Do not loop retries yourself. Shrink batches (for example fewer channels per `create_channel_structure`), or split the work and tell the user it will take a moment.
- 429 responses with `X-RateLimit-Scope: shared` are not counted against the bot.
- Bulk tools help: one `bulk_delete_messages` call replaces up to 100 deletions; `ban_members_bulk` replaces up to 200 bans.

## Common errors and what to do

| Error (code) | Meaning | Action |
| --- | --- | --- |
| Missing Permissions (50013) | Bot lacks the permission, or the target is at or above its highest role | `get_member` on the bot and the target, `list_roles` to compare positions; ask the user to raise the bot role or grant the permission |
| Missing Access (50001) | Bot cannot see the channel or guild | Check overwrites with `list_channel_permissions`; the bot's role needs `ViewChannel` |
| Unknown Channel / Message / Member / Role / User / Invite (10003 / 10008 / 10007 / 10011 / 10013 / 10006) | Wrong or deleted id | Re-list with the matching list tool; do not guess |
| Cannot send messages to this user (50007) | The user has DMs closed or blocked the bot | Do not retry; tell the user |
| Cannot execute action on this channel type (50024) | e.g. webhook or invite on an unsupported channel type | Choose a text, voice or announcement channel as appropriate |
| Thread locked (160005) | Posting in a locked thread | Unlock with `edit_thread` (needs ManageThreads) |
| Maximum number of guild roles / channels / emojis / webhooks / invites / stickers reached (30005 / 30013 / 30008 / 30007 / 30016 / 30039) | A server cap was hit | Report it; propose deleting unused items (list first, confirm deletions) |
| Reaction was blocked (90001) | The user blocked the bot or reactions are restricted | Do not retry |
| Two-factor authentication is required (60003) | The server requires 2FA for moderators and the owner account lacks it | Tell the user; only the owner can fix it |
| Invalid Form Body (50035) | An argument is outside Discord's rules (length, format, enum) | Read the field names in the error and fix that input |

Application-level (not Discord) failures:

- `Unknown toolset(s)` at startup: the `DISCORD_TOOLSETS` value has a typo.
- Empty message content or members: the Message Content / Server Members privileged intents are off in the Developer Portal or disabled with `DISCORD_PRIVILEGED_INTENTS=false`.
- A tool that is not listed: it belongs to a toolset not enabled, or it changes data and `DISCORD_READ_ONLY` is on.

## Recent Discord changes that affect bots

From the Discord developer changelog (check the dates against today):

- Channels the bot cannot View are hidden from `GET /guilds/{id}/channels` (channel obfuscation). A listing without a channel does not prove it is gone; give the bot `ViewChannel` where it must manage a channel.
- New permission flags: `PinMessages`, `BypassSlowmode`, `CreateGuildExpressions`, `CreateEvents`. Pinning needs `PinMessages` rather than `ManageMessages`.
- Audit log events for channel and role position changes (`CHANNEL_POSITION_UPDATE`, `ROLE_POSITION_UPDATE`).
- Pruning can require Administrator on guilds with the `PRUNE_REQUIRES_ADMIN` feature.
- Upload limit is 20 MiB; custom emoji files stay at 256 KB.
- Forum channels: guidelines are the topic (up to 4096 characters), up to 20 tags (names up to 20 characters, optionally moderated, with an emoji), a default reaction emoji, a default sort order and layout, and a post slowmode. A forum can require a tag on every post.

Sources: Discord Developer Documentation: rate limits, channel, guild, permissions and auto-moderation resources (docs.discord.com/developers); error code names from discord-api-types.
