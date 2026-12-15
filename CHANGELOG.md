# Changelog

## 1.2.2

- Security: every tool that takes a URL now downloads it through the guarded downloader. Before, discord.js fetched the URLs of emojis, stickers, event images, guild images, webhook avatars and message attachments itself, following redirects and reaching private addresses. The downloader also checks the address when connecting, which closes DNS names pointing to private ranges, and refuses IPv4 hidden in IPv6 and 100.64.0.0/10.
- Security: `DISCORD_ALLOWED_GUILDS` now also covers application command routes, leaving a guild, and changing an invite (its guild is looked up first).
- `list_role_members` reads members page by page over REST instead of a gateway request limited to one per 30 seconds per guild.
- Results too large for `DISCORD_MAX_OUTPUT_CHARS` are cut inside their biggest list and stay valid JSON, with a `truncated` note.
- Search results no longer cut descriptions at "e.g.". Tools that return user-written text carry the untrusted-content notice (roles, bans, reactions, event subscribers, users, channel permissions). The descriptions of the guild creation, deletion and MFA tools say that Discord restricts them for bots.
- Skill: new annex `references/discord-api-notes.md` with how Discord behaves underneath (overwrite syncing, role and channel positions, limits, intents, error codes), marked as documented, verified on a real server, or known.

## 1.2.1

- Fixes found by testing on a real server: `reorder_channels` no longer fails when channels change category (Discord accepts one category change per request), and creating roles with `create_roles` or `import_server` reads the bot's role position from Discord instead of a stale cache, which could aim at position 0 and fail with Missing Permissions.
- `import_server` accepts role names written with a leading `@`, and `search_tools` lists the requested `names` that do not exist as `unknown_names`.

## 1.2.0

- Tools are loaded on demand: the client sees only `search_tools`; the model searches by keyword and the matching tools are added to its list. No toolset to choose or enable. `DISCORD_TOOLSETS` stays as an optional limit on what can be found, and `DISCORD_EAGER_TOOLS=true` lists every tool at startup for clients that do not refresh their tool list.
- Permissions: `set_channel_permissions` now sends all the changes of a channel in one edit, a few channels at a time, and reports which channels changed, which were already as requested and which failed. Overwrites carry their type (role or member), a role name shared by two roles is an error that lists the ids (also in `import_server`), and the same role or member twice, or a permission both allowed and denied, is refused. On a category the overwrites are written one by one, which is what makes Discord carry them to the channels synced with it (verified on a real server).
- Fixes from a code review: channels of guilds outside `DISCORD_ALLOWED_GUILDS` can no longer be read through the cache, `dry_run` works when confirmation is required, batch failures keep Discord's field details and say what was applied or undone, roles are checked for room before being created, `get_server_health` uses the role member counts instead of fetching every member, `reorder_channels` numbers text-like and voice-like channels separately, `search_tools` ranks by word prefix and shorter names first, one notification per search instead of one per tool, and `npm run build` cleans `dist/`.

## 1.1.0

Tools stay general: they simplify talking to the Discord API and leave design decisions to the agent.

- Names are accepted wherever a channel or role id was asked for (exact, case-insensitive, ambiguity is explained).
- `set_channel_permissions` takes many channels and many overwrites in one call, reports which channels of a category follow it (synced, per Discord's Permission Syncing) and which have their own overwrites (`include_custom_channels` to override them), and supports `reset` and `dry_run`. `list_channel_permissions` shows role names and sync state.
- Forums are completed in one go (`forum` on `create_channel` / `edit_channel`: guidelines, tags, default reaction, sort order, layout, slowmode, required tag, first post) and `get_channel` reports what is still missing.
- `create_channel_structure` validates everything first, accepts existing categories, per-channel limits, permissions and forum settings, and rolls back on failure.
- `create_role(s)`: icons, position, rollback and `dry_run`; compact output unless `verbose`.
- `edit_channel`: channel type (text/announcement), `user_limit`, `bitrate`, region, video quality, and an honest `position`. `reorder_channels` takes an ordered list per category and verifies the result. `list_channels` returns a tree by default.
- New toolset `builder`: `enable_community_mode`, `set_server_guide` (welcome screen and onboarding with generated ids), `create_scheduled_events_bulk`, `create_emojis_bulk` (any image URLs), `export_server` / `import_server` (a layout as data), `get_server_health` (facts only).
- `edit_guild`: boost progress bar, safety alerts channel, mutable features. `edit_guild_onboarding` takes typed prompts. `read_messages` filters by type; `delete_system_messages`. `execute_webhook`: link buttons and forum posts (`thread_name`). `edit_thread`: pin forum posts.
- `delete_channel` reports what depends on the channel and has `dry_run`; `create_webhook` hides the URL unless `reveal_url`. `dry_run` on the other batch tools.
- Errors never come back empty: they say whether Discord rejected the request (nothing changed) or whether the outcome is unknown, flatten Discord's field errors and hint at Community requirements.
- Breaking for callers: `set_channel_permissions` now takes `channels` and `overwrites` lists instead of `channel_id`, `target_type` and `target_id`; `reorder_channels` takes `order`; `list_channels` returns a tree unless `layout: "flat"`.
- Source layout: one folder per toolset and one file per tool.
- Skill: no predefined layouts, permission and category rules, "finish what you start", recent Discord changes.

## 1.0.1

- Claude Code plugin asks for the bot token and options when installed (`userConfig`), instead of requiring environment variables.
- Unsubstituted `${...}` placeholders in settings are treated as unset.
- Clear error messages for disallowed intents and invalid tokens.

## 1.0.0

- Over 220 tools covering every Discord REST operation a bot token can call.
- Transparent result cache with request coalescing, write invalidation and gateway-event invalidation.
- Compact, size-limited tool output.
- Guild allowlist (`DISCORD_ALLOWED_GUILDS`), confirmation mode for destructive tools, leveled logging, per-tool statistics.
- Notice on tool results that contain user-written text.
- Toolsets and presets (`core`, `moderation`, `community`), read-only mode.
- Claude Code plugin and marketplace, MCPB manifest, Codex configuration.
- `discord-server-admin` and `discord-moderation` skills.
- Generated tool reference (`docs/TOOLS.md`), manual smoke test, release workflow.
