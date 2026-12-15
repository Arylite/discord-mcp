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

## 3. Install the plugin and enter the token

Node 20 or newer must be installed. Inside Claude Code:

```text
/plugin marketplace add Arylite/discord-mcp
/plugin install discord-mcp@arylite
```

Claude Code then asks for the **bot token** (masked, kept in its credential store) and the optional settings: default server id, toolsets, read-only mode, allowed server ids, and confirmation of destructive actions. Fill in the token and keep the defaults for the rest. Restart Claude Code, then run `/mcp`: the plugin's `discord` server should be connected. To change the non-secret options later, use `/config`; to change the token, reinstall the plugin.

The plugin also installs two skills, `discord-server-admin` and `discord-moderation`, which Claude uses automatically for server setup and moderation.

## 4. Check that it works

Run `/mcp` and look for the `discord` server of the plugin. If it shows an error, see the troubleshooting table below.

## 5. Try it

Ask Claude Code, for example:

- "List my Discord servers and the channels of the first one."
- "Set up a community server: welcome, rules, general, a voice lounge, and moderator-only channels."
- "Lock #general for now and tell me who joined in the last hour."

Read-only questions are a good first test. For writes, Claude Code asks before running tools that delete or ban.

## Claude Desktop (the Claude app)

The desktop app installs the server as an extension, no terminal needed (Node 20 or newer must still be installed):

1. Download `discord-mcp.mcpb` from the [latest release](https://github.com/Arylite/discord-mcp/releases/latest).
2. Open it (double-click), or go to **Settings > Extensions > Advanced settings > Install Extension**.
3. The app asks for the **bot token** (stored in your system keychain), an optional default server id, the toolsets and read-only mode. Fill them in and enable the extension.
4. Start a new chat and ask for something, for example "List my Discord servers".

The skills are part of the Claude Code plugin only. In the app, describe what you want (a server layout, a moderation action) and the tools do the work.

Without the extension, add the server by hand to `claude_desktop_config.json` (Settings > Developer > Edit Config), using the bundle from a clone of the repository:

```json
{
  "mcpServers": {
    "discord": {
      "command": "node",
      "args": ["C:\\path\\to\\discord-mcp\\bundle\\discord-mcp.mjs"],
      "env": { "DISCORD_TOKEN": "paste-the-token-here", "DISCORD_TOOLSETS": "core" }
    }
  }
}
```

Restart the app afterwards. This file holds the token in plain text, so prefer the extension.

## Other installs

From a clone instead of the marketplace (also for Codex or setups without plugins). These read the token from the `DISCORD_TOKEN` environment variable. In PowerShell, `[Environment]::SetEnvironmentVariable("DISCORD_TOKEN", "paste-the-token-here", "User")` keeps it for your account (open a new terminal afterwards); on macOS or Linux export it in your shell profile.

```bash
git clone https://github.com/Arylite/discord-mcp.git
cd discord-mcp
npm install && npm run build
node scripts/setup.mjs claude     # or: node scripts/setup.mjs codex
```

`setup` registers the server with `DISCORD_TOKEN` taken from your environment. See the [README](../README.md#install) for Claude Desktop (MCPB) and manual configuration.

## Keeping it safe

- Fewer tools means a shorter tool list and fewer surprises: `DISCORD_TOOLSETS=core` is a good default.
- To keep the tool list short without losing anything, turn on "Load tools on demand" (`DISCORD_DYNAMIC_TOOLSETS=true`): the model starts with the core tools and enables other groups itself. [docs/TOOLS.md](TOOLS.md) lists what each group costs.
- `DISCORD_READ_ONLY=true` exposes only tools that never change anything.
- `DISCORD_ALLOWED_GUILDS=<id>` limits the server to specific guilds.
- `DISCORD_REQUIRE_CONFIRM=true` makes destructive tools ask for an explicit confirmation first.

## Troubleshooting

| Message | Cause |
| --- | --- |
| `Discord refused the privileged intents` | Turn on the two intents in the portal (step 1) or set `DISCORD_PRIVILEGED_INTENTS=false`. |
| `Discord rejected the bot token` | The token is wrong or was reset. Copy a new one. |
| `DISCORD_TOKEN is required` | The token was not entered. With the plugin, reinstall it and fill in the bot token. With a clone install, the `DISCORD_TOKEN` variable is not visible: open a new terminal. |
| `guild_id is required` | The bot is in several servers: set `DISCORD_GUILD_ID` or name the server in your request. |
| `Missing Permissions` from Discord | The bot lacks the permission, or its highest role is below the target's. Move the bot's role up in Server Settings > Roles. |
