# Tool cookbook

Tool names are the ones exposed by the server. Toolsets can be limited with `DISCORD_TOOLSETS`; if a tool is missing, tell the user which toolset to enable (`guilds`, `channels`, `messages`, `threads`, `members`, `roles`, `invites`, `emojis`, `webhooks`, `events`, `automod`, `voice`, `users`, `applications`, `platform`, `extended`, `lookups`, `advanced`, `system`, `raw`; presets `core`, `moderation`, `community`). In read-only mode (`DISCORD_READ_ONLY=true`) only read tools exist.

Ids are 17-20 digit strings. Read them from list/get tools, never guess. `guild_id` can be omitted when the bot is in one guild or `DISCORD_GUILD_ID` is set.

## Task to tools

| Task | Tools and notes |
| --- | --- |
| Understand the server | `get_guild_info`, `list_channels`, `list_roles`, `list_members` / `search_members`, `get_audit_log` |
| Who can see or use what | `get_channel_access` (one channel, every role), `get_role_access` (one role, every channel), `list_channel_permissions` (the raw overwrites) |
| Copy or re-sync permissions | `copy_channel_permissions` (replace or merge onto many channels), `edit_channel` with `sync_permissions: true` (back to the category's overwrites) |
| Give or take a role for many members | `add_role_to_members`, `remove_role_from_members` (up to 100, with `dry_run`) |
| Scaffold a whole layout | `create_roles` then `create_channel_structure` (categories with channels, `kind` text/voice/category/announcement/forum/stage) |
| Move or reorder | `edit_channel` (`parent_id`, `position`), `reorder_channels`, `reorder_roles` |
| Copy a channel | `clone_channel` (keeps settings and overwrites) |
| Read-only or private channel | `set_channel_permissions`, `lock_channel` / `unlock_channel` (see permissions.md) |
| Announcement | `send_message` (embeds, `file_urls`), `pin_message`, `crosspost_message` for announcement channels, `create_poll` |
| Edit what the bot posted | `edit_message` (own messages only) |
| Clean up | `delete_message`, `bulk_delete_messages` (latest 2-100), `purge_user_messages` |
| Find a message | `search_messages` (scans the latest `scan_limit` messages of one channel, max 1000), `search_guild_messages` (server-side, if Discord allows it for the bot), `read_messages` with `before` / `after` / `around` |
| Welcome flow | `edit_guild_onboarding`, `edit_welcome_screen`, `get_member_verification_form` |
| Roles for members | `add_role_to_member`, `remove_role_from_member`, `set_member_roles` (replaces ALL roles), `list_role_members`, `get_role_member_counts` |
| Events | `create_scheduled_event`, `edit_scheduled_event`, `list_event_subscribers` |
| Forums | `create_channel` with `kind: forum`, `list_forum_tags`, `set_forum_tags`, `create_thread` (posts), `edit_thread` |
| Webhooks | `create_webhook`, `execute_webhook`, `edit_webhook_message` |
| Emojis, stickers, sounds | `create_emoji`, `create_sticker`, `create_soundboard_sound` (all from public image/audio URLs) |
| Slash commands | `create_application_command`, `list_application_commands`, `overwrite_application_commands` |
| Audit | `get_audit_log`, `list_invites`, `list_webhooks`, `list_integrations`, `list_bans` |
| Something no tool covers | `discord_api_get`, `discord_api_request` (see below) |

## Tool-specific facts and limits

Messages
- `send_message`: `content` up to 2000 characters, up to 10 embeds, up to 10 `file_urls` (public URLs). Mentions of users and roles are allowed; `@everyone` / `@here` only with `allow_everyone_mention`.
- Embed `color` is a hex string (`#5865F2`). Titles up to 256 characters, descriptions up to 4096, up to 25 fields.
- `read_messages`: up to 100 per call, returned oldest first. Without the Message Content intent, content of messages that do not mention the bot is empty.
- Reactions take a unicode emoji or `name:id` for custom emojis.
- `bulk_delete_messages`: 2-100 messages, Discord ignores messages older than 14 days.
- `create_poll`: 2-10 answers, `duration_hours` 1-768. `get_poll_results` gives counts; `list_poll_answer_voters` lists voters. `end_poll` works on polls the bot created.

Channels and threads
- Channel names 1-100 characters; topic up to 1024 (4096 for forum). `slowmode_seconds` 0-21600. Voice `user_limit` up to 99 (stages up to 10000).
- `create_thread`: from a message in text/announcement channels (`message_id`), or a forum post (requires `content`). `auto_archive_minutes` must be 60, 1440, 4320 or 10080. Threads do not count against the guild's channel limit.
- `set_forum_tags` replaces the whole tag list: pass the `id` of tags to keep, otherwise they are deleted and posts lose them. At most 20 tags per forum.

Members
- `list_members` and `list_role_members` need the Server Members intent.
- `timeout_member`: `minutes` 0-40320 (0 removes the timeout).
- `ban_member` / `ban_members_bulk`: `delete_message_seconds` up to 604800 (7 days); bulk ban up to 200 ids.
- `prune_members`: `dry_run` is true by default.

Events
- `voice` and `stage` events need `channel_id`; `external` events need `location` and `ends_at`. Dates are ISO 8601 with offset (`2026-12-31T20:00:00Z`). Status can be moved to `active`, `completed` or `canceled`, not back to scheduled.

Invites
- `create_invite`: `max_age_seconds` 0-604800 (0 = never expires), `max_uses` 0-100 (0 = unlimited).

Webhooks and images
- A webhook URL from `create_webhook` is a secret, shown once; do not post it publicly.
- Image and audio URLs given to tools are downloaded by the server: only public http(s) URLs, up to 8 MB, no redirects, and local/private addresses are refused.

Slash commands
- This server registers commands but does not answer interactions: a separate bot process must handle them. Prefer guild-scoped commands (`guild_id`) while testing, global ones for production.

## Freshness and caching

Read results are cached for a short time (30 seconds by default) and the cache clears itself after every write and whenever Discord reports a change, so normally you can ignore it. Messages, the audit log, voice states, invite counters and entitlements are never cached. If you suspect stale data (for example another admin just changed something through a channel that does not emit events), call `clear_cache` and read again; `get_cache_stats` shows the hit rate. Results larger than the output limit are truncated with a note saying how many items were shown: narrow the request (a smaller `limit`, a filter, `search_members`) instead of asking again for everything.

## Raw API tools

`discord_api_get` and `discord_api_request` call any REST path of the bot's API (path without `/api/v10`, e.g. `/guilds/123/preview`). Use them only when no typed tool exists, say which endpoint you call and why, and treat `discord_api_request` (POST/PUT/PATCH/DELETE) as destructive. They cannot call endpoints that need a user (OAuth) token.

## Output habits

- After bulk actions, report counts and ids (created channels, banned ids, failed ids).
- Quote Discord error messages verbatim when something fails, with the likely cause from limits-and-errors.md.
