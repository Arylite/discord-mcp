# Discord API notes (annex)

How Discord behaves underneath the tools, so you can predict results and explain failures. Each point says where it comes from:

- **Documented**: stated in the Discord Developer Documentation.
- **Verified**: observed on a real server while building this project (checked with the bot, not assumed).
- **Known**: widely observed behaviour that the documentation does not spell out. Treat it as likely, and check the reply.

## Identity and formats

- **Documented**: every id is a snowflake. Send and read it as a string of 17 to 20 digits, never as a number (the value exceeds what a double holds).
- **Documented**: permissions travel as bitfields written as decimal strings. The tools take permission names (`ViewChannel`, `SendMessages`, ...) and convert them.
- **Documented**: the audit log reason is a header limited to 512 characters. The `reason` argument of the write tools fills it.
- **Documented**: a validation error (`50035 Invalid Form Body`) names the failing field path, for example `name: Too long`. The tools pass that path on; read it before retrying.

## Channels

- **Documented**: a guild holds at most 500 channels (categories included) and a category at most 50. Threads do not count.
- **Documented**: forum, media, announcement and stage channels, and the rules and updates channels of onboarding, need the `COMMUNITY` feature. Without it Discord rejects the creation. `enable_community_mode` turns it on and needs a verification level, a content filter and two existing channels.
- **Documented**: channel types are numbers (0 text, 2 voice, 4 category, 5 announcement, 13 stage, 15 forum, 16 media). The tools use names.
- **Verified**: positions are numbered per group inside a category. Text-like channels (text, announcement, forum, media) are shown before voice-like ones (voice, stage), and each group counts from 0. Categories are numbered among themselves. Asking for one global order does not work: `reorder_channels` numbers each group by itself and reads the result back.
- **Verified**: Discord accepts only one category change per bulk position request (`40009 Only one channel can have a parent_id modified at a time`). Sending the parent of channels that did not move counts as a change too. `reorder_channels` therefore moves each channel that really changes category on its own, then sends the whole order without parents.
- **Known**: renaming a channel or changing its topic is limited to about 2 changes per 10 minutes per channel, with a much longer wait on the 429 reply. Plan renames in one pass, not in a loop.
- **Documented**: channels the bot cannot see (`ViewChannel`) are missing from listings. A channel absent from `list_channels` may still exist.

## Permission overwrites

- **Documented**: an overwrite targets one role or one member and carries an `allow` and a `deny` bitfield. The type (role or member) must be given with it. A role id and a user id look alike, so the tools take `role` or `member_id` and set the type.
- **Documented**: the target's `@everyone` role has the guild id as its own id.
- **Verified**: a channel is "synced" when its overwrites equal its category's. Changing the category's overwrites **one target at a time** (PUT or DELETE on `/channels/{id}/permissions/{target}`) is carried to the synced channels by Discord. Replacing the whole list in one edit (PATCH with `permission_overwrites`) changes the category but **leaves its synced channels as they were**. `set_channel_permissions` therefore writes categories one target at a time and normal channels in one edit.
- **Verified**: channels with their own overwrites are never touched by a category change. `include_custom_channels` writes them explicitly, which replaces the setup they had on purpose.
- **Verified**: writing an overwrite that equals the current one changes nothing. The tool reports it as `already_as_requested`.
- **Documented**: editing one overwrite sets the listed permissions and keeps the others. A permission cannot be both allowed and denied in the same overwrite.
- **Documented**: Administrator ignores every overwrite; the owner too. Channel overwrites ignore role hierarchy. See [permissions.md](permissions.md) for the computation order.

## Roles

- **Documented**: a guild holds at most 250 roles. `@everyone` is position 0 and always the lowest.
- **Verified**: a newly created role takes position 1, just above `@everyone`, and every other role moves up by one. Positions you read before creating a role are out of date afterwards, including the bot's own role. `create_roles` and `import_server` read them again from Discord before placing anything.
- **Documented**: the bot can only create, edit, move or give roles **below** its highest role, and can only move roles to a position below it. Asking for a position at or above the bot role, or position 0, fails with `50013 Missing Permissions`.
- **Verified**: if the bot's role sits near the bottom there is no room for new roles under it (a role at position 1 leaves room for none). The tools check this before creating anything and say which role to move up. The fix is in Server Settings > Roles, by a human who outranks the bot.
- **Documented**: roles managed by an integration (the bot's own role, boosts, subscriptions) cannot be assigned or deleted by hand.
- **Documented**: two roles can share a name. A name is only a lookup key: when it matches several roles the tools stop and list the ids; pass the id.
- **Documented**: `GET /guilds/{id}/roles/member-counts` returns how many members hold each role without fetching members. It needs no privileged intent. `get_role_member_counts` and `get_server_health` use it.

## Members and intents

- **Documented**: listing members and receiving member events needs the privileged **Server Members** intent; reading message text needs **Message Content**. Both are switched on in the Developer Portal (and need approval once a bot is in many servers). Without them the data is empty, not an error.
- **Documented**: the bot cannot ban, kick, time out or change the roles of the owner or of anyone whose highest role is at or above its own.
- **Documented**: a timeout lasts at most 28 days.
- **Documented**: bulk deletion of messages takes 2 to 100 ids, each younger than 14 days. Older messages are removed one by one, which is slow and rate limited.

## Rate limits

- **Documented**: there is a global limit of 50 requests per second, plus a limit per route bucket. A 429 reply says how long to wait. The client library queues and retries by itself; a long wait in a tool call is usually this queue.
- **Known**: bulk work (many channels, roles or emojis) is slow because each item is a request. The batch tools validate everything first so that a bad item fails before the first request, and roll back on failure when asked.
- **Documented**: the results of read tools may be served from the cache. After a write the cache entries for that guild are cleared; `clear_cache` forces it.

## Other limits worth knowing

- **Documented**: 15 webhooks per channel, 1000 active invites per guild, 25 embed fields, 6000 characters across one message's embeds, 2000 characters of message content.
- **Documented**: custom emoji files are at most 256 KB; the number of slots depends on the boost level. Stickers 512 KB.
- **Documented**: a webhook URL is a secret; anyone holding it can post. The tools hide it unless asked.
- **Documented**: a forum holds at most 20 tags; each tag name is at most 20 characters.
- **Documented**: inviting a bot with the `bot` scope grants the permissions chosen in the invite, and the bot role is created with them. A bot added with fewer permissions than a task needs fails with `50013` until a human raises them.

## Reading errors

| Code | Meaning in practice |
| --- | --- |
| `50013` Missing Permissions | The bot lacks the permission, or its highest role is not above the target, or a position asked for is at or above the bot role. |
| `50001` Missing Access | The bot cannot see the channel or the guild. Give it `ViewChannel`, or check it is in the server. |
| `50035` Invalid Form Body | A field is wrong; the reply names it. Nothing was changed by that request. |
| `40009` (observed) | More than one category change in a single bulk position request. |
| `30005`, `30007` and the like | A guild limit is reached (roles, webhooks, ...). Free a slot first. |
| `429` | Rate limited. Wait for the time given; the tools retry for you. |

More codes and limits are in [limits-and-errors.md](limits-and-errors.md).

## Testing without risk

When you must check how Discord reacts, do it on a server made for that: create temporary channels and roles with an obvious prefix, check the result by reading it back (`list_channel_permissions`, `list_channels`), and delete everything you created, including after a failure. Read the effect, do not trust the reply alone.
