# discord-mcp

[![CI](https://github.com/Arylite/discord-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/Arylite/discord-mcp/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/Arylite/discord-mcp?include_prereleases&sort=semver)](https://github.com/Arylite/discord-mcp/releases)
[![License: MIT](https://img.shields.io/github/license/Arylite/discord-mcp)](LICENSE)
[![Node](https://img.shields.io/badge/node-%E2%89%A520-339933?logo=nodedotjs&logoColor=white)](.nvmrc)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](tsconfig.json)
[![MCP](https://img.shields.io/badge/MCP-server-5865F2)](https://modelcontextprotocol.io)
[![Discord API coverage](https://img.shields.io/badge/Discord%20API%20coverage-100%25-brightgreen)](#api-coverage)
[![Last commit](https://img.shields.io/github/last-commit/Arylite/discord-mcp)](https://github.com/Arylite/discord-mcp/commits/main)

An MCP server that lets an LLM create and run a Discord server: channels, roles, permissions, messages, threads, members, moderation, AutoMod, events, webhooks, emojis, slash commands, onboarding and more. It works out of the box with Claude Code, Codex CLI, Claude Desktop and any other MCP client (stdio transport).

- **Over 220 tools** covering **100% of the Discord REST operations a bot token can call** (checked by `npm run coverage` against the official route list). Two raw tools reach anything Discord adds later. The full list is in [docs/TOOLS.md](docs/TOOLS.md), generated from the code.
- **Transparent result cache**: repeated reads are served from memory, concurrent identical reads share one request, and the cache clears itself after writes and when Discord reports a change.
- **Small tool list**: the client sees one tool, `search_tools`; the model finds the tools it needs by keyword and they are loaded on demand. Nothing to configure.
- **Safe defaults**: read-only mode, a guild allowlist, optional confirmation of destructive tools, destructive tools annotated, `@everyone` pings blocked, dry-run prune, SSRF-guarded image downloads, and a notice on results that contain user-written text.
- Ships a **Claude Code plugin + marketplace**, an **MCPB bundle** and skills that teaches the model how to administer a server well.

## Install

You need a bot first:

1. Create an application and a bot at <https://discord.com/developers/applications>.
2. In **Bot**, enable **Server Members Intent** and **Message Content Intent** (or set `DISCORD_PRIVILEGED_INTENTS=false` and accept that member lists and message text will be limited).
3. Copy the bot token and invite the bot to your server with the permissions you want the model to have (`Administrator` is the simplest on a private test server). Scope: `bot`.

**New here? Follow the step-by-step [Getting started](docs/GETTING_STARTED.md).** Otherwise pick one:

### Claude Code: plugin (recommended)

```text
/plugin marketplace add Arylite/discord-mcp
/plugin install discord-mcp@arylite
```

Claude Code asks for the bot token (masked) and the optional settings when the plugin is installed. The plugin also adds the `discord-server-admin` and `discord-moderation` skills. The repository includes a prebuilt single-file bundle (`bundle/discord-mcp.mjs`), so no `npm install` is needed.

### Claude Code: manual

```bash
git clone https://github.com/Arylite/discord-mcp.git && cd discord-mcp
npm install && npm run build && npm run bundle
DISCORD_TOKEN=your-token node scripts/setup.mjs claude          # add --scope project to share via .mcp.json
```

Or by hand: `claude mcp add discord -e DISCORD_TOKEN=your-token -- node /path/to/discord-mcp/bundle/discord-mcp.mjs`. A project-scope example with environment expansion is in [examples/claude-code.mcp.json](examples/claude-code.mcp.json).

### Codex CLI

```bash
DISCORD_TOKEN=your-token node scripts/setup.mjs codex
```

or copy [examples/codex-config.toml](examples/codex-config.toml) into `~/.codex/config.toml`. Codex may not refresh its tool list when tools are added, so the example sets `DISCORD_EAGER_TOOLS=true` (all tools listed at startup) with a limited `DISCORD_TOOLSETS`.

### Claude Desktop

Download `discord-mcp.mcpb` from the [latest release](https://github.com/Arylite/discord-mcp/releases/latest) and open it; Claude Desktop asks for the bot token and stores it securely. To build the file yourself: `npx @anthropic-ai/mcpb pack` (uses [manifest.json](manifest.json)). Or add it to `claude_desktop_config.json` like any stdio server (`command: node`, `args: [".../bundle/discord-mcp.mjs"]`, `env: { DISCORD_TOKEN }`).

## Configuration

All settings are environment variables. Empty values count as unset.

| Variable | Default | Description |
| --- | --- | --- |
| `DISCORD_TOKEN` | required | Bot token. |
| `DISCORD_GUILD_ID` | | Default guild for tools that take `guild_id`. If unset and the bot is in one guild, that guild is used. |
| `DISCORD_READ_ONLY` | `false` | Expose only tools that never change Discord. |
| `DISCORD_ALLOWED_GUILDS` | | Comma-separated guild ids. The server refuses every request that targets another guild and removes the raw API and guild-creation tools. |
| `DISCORD_REQUIRE_CONFIRM` | `false` | Destructive tools only describe what they would do until called again with `confirm: true`. |
| `DISCORD_LOG_LEVEL` | `info` | `silent`, `error`, `info` or `debug` (debug logs every tool call with its duration). Logs go to stderr. |
| `DISCORD_EAGER_TOOLS` | `false` | List every tool at startup instead of loading on demand. Only for clients that ignore tool list updates (use with `DISCORD_TOOLSETS` to keep the list short). |
| `DISCORD_TOOLSETS` | all | Optional limit on which tool groups can be found (toolset names or presets `core`, `moderation`, `community`). Not needed for a short tool list: tools are loaded on demand. |
| `DISCORD_PRIVILEGED_INTENTS` | `true` | Request the Server Members and Message Content intents. |
| `DISCORD_CACHE_TTL_SECONDS` | `30` | Default lifetime of cached reads. `0` disables the cache. |
| `DISCORD_MAX_OUTPUT_CHARS` | `50000` | Longer results are truncated (lists are cut on item boundaries). |

### Toolsets and presets

| Toolset | Covers |
| --- | --- |
| `guilds` | guild info and settings, audit log, prune, templates, welcome screen, vanity URL |
| `channels` | create/edit/delete, structure scaffolding, permissions, lock/unlock, forum tags |
| `messages` | send, read, search, edit, delete, purge, reactions, pins, polls |
| `threads` | create, list, edit, members |
| `members` | search, nicknames, timeout, kick, ban, bulk ban, roles of members, permissions |
| `roles` | create, edit, reorder, assign |
| `invites` | create, list, revoke |
| `emojis` | emojis and stickers |
| `webhooks` | create, post, edit messages |
| `events` | scheduled events |
| `automod` | AutoMod rules |
| `voice` | voice states, move/mute, stages |
| `users` | bot info, user lookup, DMs, presence |
| `applications` | slash commands, application settings, SKUs and entitlements, application emojis |
| `platform` | onboarding, soundboard, widget, raid protection, bot profile, and other platform features |
| `extended` | computed permissions, poll voters, subscriptions, lobbies, voice state, invite targets |
| `lookups` | single-item reads (`get_role`, `get_emoji`, ...), widget image |
| `advanced` | multi-field member edit, add user via OAuth, Slack/GitHub webhooks, invite target users, edits of stickers, templates, stages |
| `system` | cache statistics, server statistics, cache clearing |
| `raw` | `discord_api_get`, `discord_api_request` for any endpoint |

Presets: `core` (guilds, channels, messages, threads, members, roles, system), `moderation` (guilds, channels, messages, members, roles, automod, voice, invites, system) and `community` (core plus invites, emojis, events, webhooks). Example: `DISCORD_TOOLSETS=core,automod,events`. With on-demand loading you rarely need this; it limits what can be found, or what is listed with `DISCORD_EAGER_TOOLS`.

## Performance

These apply automatically, no tool call needs to know about them:

- **Result cache.** Read tools are cached for `DISCORD_CACHE_TTL_SECONDS`. Volatile data is never cached (messages, audit log, voice states, invite counters, entitlements; see [src/cache-policy.ts](src/cache-policy.ts)), reference data is cached for an hour. Any write clears the cache, except writes that cannot change a cached read (messages, reactions, DMs, presence).
- **Change events.** The gateway events for channels, roles, members, emojis, bans, events, webhooks and so on clear the cache too, so edits made by other people show up immediately.
- **Request coalescing.** Identical reads in flight at the same time share one Discord request.
- **Zero-request reads.** Channel, role, emoji and guild lists come from the client's gateway cache.
- **Compact output.** JSON without indentation or null fields, and results capped at `DISCORD_MAX_OUTPUT_CHARS` with lists cut on whole items, which saves tokens.
- **Lean client.** No presence or reaction caching, a short message cache with a sweeper, request timeout and retries.
- `get_cache_stats` shows hits, misses and hit rate; `get_server_stats` adds per-tool call counts, errors and durations; `clear_cache` forces fresh reads.

## Safety

- `DISCORD_ALLOWED_GUILDS` is enforced on every REST request, not per tool, so no tool can bypass it. Archived threads and DMs are not in the client cache and cannot be attributed to a guild, so for those two cases it is best effort.
- Tools that return text written by users (messages, member names, topics, audit log) put a notice before the data telling the model to treat it as data, not instructions. This reduces prompt-injection risk but does not remove it: use read-only mode or a small toolset when reading content from people you do not trust.
- Every tool carries `readOnlyHint` or `destructiveHint`, so MCP clients can ask before deleting, kicking or banning.
- `send_message` and webhooks never ping `@everyone` or `@here` unless `allow_everyone_mention` is set.
- `prune_members` is a dry run unless `dry_run` is false.
- Write tools accept `reason`, recorded in the Discord audit log.
- Every URL given to a tool (images, audio, files, avatars) is downloaded by the server itself: http(s) only, no redirects, 8 MB maximum, and the address is checked when connecting, so private, local, carrier-grade NAT and IPv4-in-IPv6 addresses are refused even behind a DNS name.
- The server never logs the token, and the config loader rejects invalid settings at startup.

## API coverage

```bash
npm run coverage
```

compares every HTTP operation documented in `discord-api-types` (the official route list that discord.js uses) with the tools. The script fails when Discord adds a route nobody classified or when a tool name it references disappears. Currently every operation usable with a bot token has a typed tool; the others need a user OAuth/Bearer token, an interaction token, or are deprecated (`node scripts/coverage.mjs --list` prints each with its reason).

## The skill

Two skills ship with the plugin. `discord-moderation` is a short incident playbook (raids, spam, removing a member, cleanup). `skills/discord-server-admin` teaches the model how to inspect first, plan and confirm, apply in dependency order, verify, and respond to incidents. It includes permission recipes, an AutoMod and raid-response playbook, a tool cookbook and a limits and errors reference, all based on Discord's developer documentation. Both are loaded automatically by the plugin; for other setups copy the folders to `.claude/skills/`.

## Development

```bash
npm install
npm run verify       # everything below, as run by CI
npm run lint         # Biome (lint + format check); npm run lint:fix to apply
npm run typecheck    # tsc --noEmit
npm test             # build + node:test (cache, output, handlers, allowlist, manifests, skills, privacy scan)
npm run coverage     # API coverage check
npm run bundle       # single-file bundle for plugins and MCPB
npm run docs         # regenerate docs/TOOLS.md
npm run smoke        # manual end-to-end check on a throwaway server (needs a bot token)
```

```text
src/
  index.ts          entry point: config, Discord login, cache, stdio transport
  access.ts         guild allowlist enforced at the REST client (guild, channel, application command, leave and invite routes)
  logger.ts         leveled stderr logging
  metrics.ts        per-tool call statistics
  config.ts         environment parsing (zod); empty values are treated as unset
  discord.ts        discord.js client, intents, cache limits
  server.ts         builds the MCP server (on-demand loading, search_tools)
  toolsets.ts       toolsets, presets and their summaries
  tooling.ts        defineTool(): caching, invalidation, output formatting and errors around every tool
  cache.ts          TTL cache with request coalescing
  cache-policy.ts   which reads are cacheable and which writes keep the cache
  invalidation.ts   gateway events that clear the cache
  output.ts         compact JSON and truncation
  resolvers.ts      id lookups with clear errors
  schemas.ts        shared zod schemas
  serializers.ts    discord.js objects to compact snake_case JSON
  media.ts          guarded download of images and sounds
  tools/            one folder per toolset, one file per tool, plus a shared.ts for helpers used by several of them
                    (forum settings, layouts, onboarding and the like live next to the tools that use them)
scripts/            bundle, setup, coverage
skills/             the discord-server-admin skill
docs/               generated tool reference
test/               node:test suite
```

### Adding a tool

Add a file in the toolset folder under `src/tools/` that exports a `defineTool(...)` factory and list it in that folder's `index.ts`, or create a new folder exporting a `ToolFactory` and register it in `TOOLSETS` in `src/toolsets.ts`. The root of `src/` only holds code shared by every tool (cache, config, resolvers, serializers, schemas):

```ts
defineTool({
  name: "get_channel",
  title: "Get channel",
  description: "Get details about a single channel.",
  access: "read", // "read" | "write" | "destructive"
  input: { channel_id: snowflake },
  handler: async ({ channel_id }) => serializeChannel(await resolve.channel(channel_id)),
});
```

Handler arguments are typed from `input`. Return plain data (it is formatted and cached for you), `ImageResult` for images, and throw `ToolError` for messages meant for the model. If the data is volatile, add the tool to `CACHE_POLICY`; if a write cannot affect cached reads, add it to `WRITES_KEEPING_CACHE`. Then add the endpoint to `scripts/coverage.mjs` and run `npm test` and `npm run coverage`.

See [CONTRIBUTING.md](CONTRIBUTING.md) for conventions and the release checklist, [SECURITY.md](SECURITY.md) for the security policy and [CHANGELOG.md](CHANGELOG.md).

## Updating

The server keeps nothing on disk: no database, no cache file, no logs (logs go to stderr). The only things that belong to you are your settings, and they live in the client:

- Claude Code plugin: `/plugin marketplace update arylite`, then update `discord-mcp`. The bot token and options you entered are stored by Claude Code and survive updates; the plugin folder itself is replaced, which is why nothing is written there. Restart the session to load the new version.
- Claude Desktop (MCPB): install the new `.mcpb` over the old one; your settings stay.
- Manual setups: pull and rebuild (`git pull && npm ci && npm run build`); the environment variables are unchanged.

Compatibility rules: environment variables and plugin options are never renamed or made mandatory in a minor release, and a tool whose inputs change is listed in the [changelog](CHANGELOG.md).

## License

MIT
