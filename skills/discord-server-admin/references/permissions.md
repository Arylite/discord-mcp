# Permissions

Everything here is from the Discord Developer Documentation (permissions topic) unless marked otherwise.

## How a member's permissions are computed

In order, later steps override earlier ones:

1. `@everyone` base permissions (guild level)
2. The member's roles, guild level (combined)
3. Channel overwrite: `@everyone` deny
4. Channel overwrite: `@everyone` allow
5. Channel overwrite: role denies
6. Channel overwrite: role allows
7. Channel overwrite: member deny
8. Channel overwrite: member allow

Facts that follow from it:

- The server owner has every permission. `Administrator` bypasses all channel overwrites.
- Channel overwrites do not obey role hierarchy: if one role denies `ViewChannel` and another allows it, the user can see the channel regardless of which role is higher. Role position only matters for managing roles and members.
- Because of that order, a role allow beats an `@everyone` deny, and a member-specific overwrite beats any role overwrite.
- Denying `ViewChannel` implicitly removes the other channel permissions. Denying `SendMessages` implicitly removes `MentionEveryone`, `SendTTSMessages`, `AttachFiles`, `EmbedLinks`.
- Threads inherit the parent channel's overwrites, except that sending in a thread needs `SendMessagesInThreads`, not `SendMessages`.
- A timed-out member loses all permissions except `ViewChannel` and `ReadMessageHistory` (owners and Administrators are exempt).

To debug "why can't X see or write in Y", use `get_channel_permissions_for_member`, or `get_member_permissions` with `channel_id`, then `list_channel_permissions` to find the overwrite that causes it.

## Role hierarchy (what the bot can touch)

Roles are ordered by position; `@everyone` is 0. The bot:

- can assign, edit, delete and reorder only roles strictly below its highest role;
- can only grant permissions it holds itself;
- can kick, ban, time out and change the nickname only of members whose highest role is below the bot's;
- cannot add or remove managed roles (roles owned by an integration or bot).

If a call fails with Missing Permissions, check positions with `list_roles` and `get_member`. Only a human with Manage Roles above the bot can move the bot's role up.

## Permissions that deserve care

Per the docs, these require the owner account to have two-factor authentication when the server has "require 2FA for moderators" on: `KickMembers`, `BanMembers`, `Administrator`, `ManageChannels`, `ManageGuild`, `ManageMessages`, `ManageRoles`, `ManageWebhooks`, `ManageGuildExpressions`, `ManageThreads`. `set_guild_mfa_level` toggles that requirement (owner only).

Never give any of the following to `@everyone` or a broad member role: `Administrator`, `ManageGuild`, `ManageRoles`, `ManageChannels`, `ManageWebhooks`, `ManageMessages`, `KickMembers`, `BanMembers`, `ModerateMembers`, `MentionEveryone`. Discord's own guidance: keep Manage Channels, Manage Server and webhook creation away from roles that do not need them.

Permission names accepted by the tools are discord.js names, e.g. `ViewChannel`, `SendMessages`, `ReadMessageHistory`, `ManageMessages`, `AddReactions`, `AttachFiles`, `EmbedLinks`, `Connect`, `Speak`, `UseApplicationCommands`, `CreatePublicThreads`, `SendMessagesInThreads`.

## Recipes

All use `set_channel_permissions` (`allow` / `deny` arrays; roles by name or id, `@everyone` by name). Send every channel and overwrite of a task in one call.

| Goal | Overwrites |
| --- | --- |
| Read-only channel (rules, announcements) | `@everyone`: deny `SendMessages`, `AddReactions` (optional), `CreatePublicThreads`, `SendMessagesInThreads`. Staff role: allow `SendMessages` |
| Quick lock during an incident | `lock_channel` (denies `SendMessages`, `AddReactions`, `SendMessagesInThreads` for `@everyone`); `unlock_channel` resets them to inherited |
| Private staff category | On the category: `@everyone` deny `ViewChannel`; Moderator and Admin allow `ViewChannel`. The tool updates the synced channels of the category too (`apply_to_children`); channels with their own overwrites are reported and untouched, so read that list |
| Members-only area | `@everyone` deny `ViewChannel`; `Member` allow `ViewChannel` (and `ReadMessageHistory`) |
| Post-only-by-bots channel (CI alerts) | `@everyone` deny `SendMessages`; post with `execute_webhook` or the bot (give the bot's role an explicit allow if its role does not already have `SendMessages` there) |
| Voice channel for a role | `@everyone` deny `Connect`; role allow `Connect`, `Speak` |
| Media-free channel | `@everyone` deny `AttachFiles`, `EmbedLinks` |
| Slowmode instead of a lock | `edit_channel` with `slowmode_seconds` (0-21600) |
| Restore inheritance | `remove_channel_permissions` for that target |

Overwrites replace the listed permissions only; unlisted ones stay as they were. To set a permission back to neutral, remove the overwrite or use `unlock_channel` for the standard lock set.

## Pre-flight checklist for permission changes

1. Does a change on `@everyone` hide channels from the bot itself? Keep an explicit allow for the bot's role on anything you gate.
2. Does a role that gains `Manage*` permissions sit below the bot? Otherwise the bot cannot later undo the change.
3. Are there member-level overwrites that will silently override your role rules? `list_channel_permissions` shows them.
4. After the change, test with `get_channel_permissions_for_member` for one real member of each affected role.

Sources: Discord Developer Documentation, Permissions topic (docs.discord.com/developers/topics/permissions); Discord's role setup blog post.
