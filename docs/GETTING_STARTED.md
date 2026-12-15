# Getting started

From zero to a Discord server controlled by Claude Code, in about ten minutes.

## 1. Create the bot

1. Open the [Discord developer portal](https://discord.com/developers/applications) and choose **New Application**.
2. In **Bot**, choose **Reset Token** and copy the token. Treat it like a password.
3. Still in **Bot**, turn on **Server Members Intent** and **Message Content Intent**, then save. Without them the server refuses to start (or set `DISCORD_PRIVILEGED_INTENTS=false` and accept limited member lists and message text).

## 2. Invite it to a server

1. In **OAuth2**, open the **URL Generator** and tick the scope `bot`.
2. Tick the permissions the model should have. `Administrator` is the simplest on a test server. For a real server, grant only what you need (Manage Channels, Manage Roles, Moderate Members, and so on).
3. Open the generated URL and pick your server.

Start with a throwaway test server: the model can create and delete channels and roles.

## 3. Give Claude Code the token

Claude Code reads `DISCORD_TOKEN` from its environment, so set it before it starts.

Windows (PowerShell), saved for your user account:

```powershell
[Environment]::SetEnvironmentVariable("DISCORD_TOKEN", "paste-the-token-here", "User")
```

macOS or Linux, in `~/.zshrc` or `~/.bashrc`:

```bash
export DISCORD_TOKEN="paste-the-token-here"
```

Open a new terminal afterwards so the variable is picked up. Optional settings (`DISCORD_GUILD_ID`, `DISCORD_TOOLSETS`, `DISCORD_READ_ONLY`, ...) are listed in the [README](../README.md#configuration) and are read the same way.

## 4. Install the plugin

Node 20 or newer must be installed. Then, inside Claude Code:

```text
/plugin marketplace add Arylite/discord-mcp
/plugin install discord-mcp@arylite
```

Restart Claude Code, then run `/mcp`: the `discord` server should be listed as connected. The plugin also installs two skills, `discord-server-admin` and `discord-moderation`, which Claude uses automatically for server setup and moderation.

## 5. Try it

Ask Claude Code, for example:

- "List my Discord servers and the channels of the first one."
- "Set up a community server: welcome, rules, general, a voice lounge, and moderator-only channels."
- "Lock #general for now and tell me who joined in the last hour."

Read-only questions are a good first test. For writes, Claude Code asks before running tools that delete or ban.

## Other installs

Install from a clone instead of the marketplace (also how to use it with Codex or without plugins):

```bash
git clone https://github.com/Arylite/discord-mcp.git
cd discord-mcp
npm install && npm run build
node scripts/setup.mjs claude     # or: node scripts/setup.mjs codex
```

`setup` registers the server with `DISCORD_TOKEN` taken from your environment. See the [README](../README.md#install) for Claude Desktop (MCPB) and manual configuration.

## Keeping it safe

- Fewer tools means a shorter tool list and fewer surprises: `DISCORD_TOOLSETS=core` is a good default.
- `DISCORD_READ_ONLY=true` exposes only tools that never change anything.
- `DISCORD_ALLOWED_GUILDS=<id>` limits the server to specific guilds.
- `DISCORD_REQUIRE_CONFIRM=true` makes destructive tools ask for an explicit confirmation first.

## Troubleshooting

| Message | Cause |
| --- | --- |
| `Discord refused the privileged intents` | Turn on the two intents in the portal (step 1) or set `DISCORD_PRIVILEGED_INTENTS=false`. |
| `Discord rejected the bot token` | The token is wrong or was reset. Copy a new one. |
| `DISCORD_TOKEN is required` | The variable is not visible to Claude Code. Open a new terminal and start Claude Code from it. |
| `guild_id is required` | The bot is in several servers: set `DISCORD_GUILD_ID` or name the server in your request. |
| `Missing Permissions` from Discord | The bot lacks the permission, or its highest role is below the target's. Move the bot's role up in Server Settings > Roles. |
