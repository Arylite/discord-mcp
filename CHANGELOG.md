# Changelog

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
