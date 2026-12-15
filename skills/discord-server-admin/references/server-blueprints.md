# Server blueprints

Discord's own guidance: start with a small core set of channels and add more only when there is demand, group channels in categories, and keep roughly four to five channels per category in a first layout. A category holds at most 50 channels; a channel name is 1-100 characters.

Always adapt to what `list_channels` / `list_roles` already show. These are starting points to propose, not to impose.

## Conventions

- Channel names: lowercase words joined by hyphens (`general-chat`). Category names in caps or title case are a matter of taste; stay consistent with the existing server.
- Put a topic on every text channel: one sentence saying what belongs there. It is the cheapest onboarding.
- Role names say what the role is for, not who has it (`Moderator`, `Member`, `Event Host`). Reserve colors for staff and a few functional roles; hoist (`hoist: true`) only roles members should see grouped in the sidebar.
- Create roles top-down in importance, then use `reorder_roles` once so the final hierarchy is explicit.

## Role ladder (common to all blueprints)

| Role | Purpose | Permissions (beyond @everyone defaults) |
| --- | --- | --- |
| Admin | Owner's deputies, very few people | Administrator only if truly needed; otherwise the specific Manage* permissions |
| Moderator | Day-to-day moderation | ManageMessages, ModerateMembers (timeout), KickMembers, MuteMembers, ManageThreads, ViewAuditLog. Add BanMembers only for trusted senior mods |
| Helper / Event Host | Light-touch roles | ManageThreads or MentionEveryone in one channel via overwrite, not guild-wide |
| Member | Verified/regular people | Whatever the community channels need |
| Bots | One role per bot | Only what that bot needs; keep below Moderator |

Place the MCP bot's own role above every role it must assign or moderate, and below Admin. The bot cannot sort or edit roles at or above its highest role.

## Blueprint A: general community

```
INFO
  welcome-and-rules      read-only; rules, how to get roles
  announcements          announcement channel, staff post only
  roles-and-faq          read-only
COMMUNITY
  general
  introductions
  media-share
  off-topic
VOICE
  Lounge (voice)
  Chill (voice)
  Events (stage)
STAFF (private)
  staff-chat
  mod-log
  mod-voice (voice)
```

Roles: Admin, Moderator, Member (optional gate, see below), plus interest roles if wanted.

## Blueprint B: gaming community / clan

```
INFO: welcome-and-rules, announcements, patch-notes
GENERAL: general, clips-and-screenshots, looking-for-group
GAME CHANNELS (one category per game, 4-5 channels): game-chat, builds-and-tips, ranked, trading
VOICE: Lobby, Squad 1..N (voice, user_limit 5), AFK
EVENTS: tournaments (forum), event-voting (poll), events (stage)
STAFF (private): staff-chat, mod-log, applications
```

Use forum channels (`kind: forum`) for LFG posts, builds and guides: one post per topic, tags via `set_forum_tags`.

## Blueprint C: support / customer community

```
START HERE: welcome-and-rules, announcements, how-to-get-help
SUPPORT: help (forum, tags: bug, question, feature-request, solved), faq (read-only)
COMMUNITY: general, showcase, feedback
STAFF (private): support-team, escalations, mod-log
```

Roles: Staff, Moderator, Verified Customer (granted by a bot or manually), Member. Use forum tags for status and `edit_thread` (`archived`, `locked`) to close solved posts.

## Blueprint D: open-source / dev project

```
INFO: welcome-and-rules, announcements, releases
PROJECT: general, help (forum), contributors, showcase
DEV: dev-discussion, ci-alerts (webhook only), design
STAFF (private): maintainers, mod-log
```

`ci-alerts`: create a webhook with `create_webhook`, hand the URL to the CI owner privately, and deny `SendMessages` for everyone else in that channel.

## Optional: member gate

For servers that need a verification step:

1. Create a `Member` role.
2. Deny `ViewChannel` for `@everyone` on every category except INFO (`set_channel_permissions`, target_type `role`, target_id = the guild id).
3. Allow `ViewChannel` for `Member` on the gated categories.
4. Tell the user how members receive the role (a rules-acceptance bot, manual approval, or Discord onboarding via `edit_guild_onboarding`).

Check against [permissions.md](permissions.md) before applying: a mistake here can hide the whole server from everyone including the bot, so keep the bot's role or the bot itself allowed everywhere.

## Applying a blueprint

1. Show the tree and the role list, get confirmation.
2. `create_roles`, then `reorder_roles`.
3. `create_channel_structure` (one call for all categories and their channels).
4. `set_channel_permissions` for staff categories, read-only channels, the gate.
5. `send_message` the rules and welcome text, `pin_message` them. Rules text must come from the user or be approved by them.
6. `edit_guild` for system channel (`system_channel_id`), rules channel, verification level (see moderation-and-safety.md).
7. Verify with `list_channels`, `list_roles`, `list_channel_permissions` on the private categories.

Sources: Discord community setup guides at discord.com/community, Discord Developer Documentation (channel resource).
