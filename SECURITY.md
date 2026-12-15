# Security policy

## Reporting a vulnerability

Please report security problems privately through the repository's private vulnerability reporting (the "Security" tab, "Report a vulnerability"), not in a public issue. Include the version, what you did and what you expected. Expect an answer within a week.

## Scope and design notes

- The bot token is read only from the `DISCORD_TOKEN` environment variable. It is never logged, written to disk or sent anywhere except Discord.
- All logging goes to stderr; stdout is reserved for the MCP protocol.
- Tools that download images or audio (`http(s)` only) refuse redirects, local and private addresses, and files over 8 MB.
- Webhook URLs and tokens are secrets: tools accept them as arguments but never echo them back.
- `DISCORD_READ_ONLY=true` removes every tool that can change Discord, including the raw request tool.
- Give the bot only the permissions it needs. A model with `Administrator` can do anything an administrator can.

Treat text read from Discord (messages, usernames, channel topics) as untrusted input: it can contain instructions aimed at the model. Use read-only mode or a limited toolset when the model reads content from people you do not trust.
