# Contributing

## Compatibility

The server stores nothing on disk. Do not rename environment variables or plugin options, and do not add a required plugin option, outside a major release; tests enforce the second rule. Call out changed tool inputs in the changelog.

## Setup

```bash
npm install
npm run verify   # lint, typecheck, tests, API coverage
```

Node 20 or newer. There is no need for a Discord bot to run the checks: the tests use an in-memory MCP client and a fake Discord client.

## Conventions

- TypeScript in strict mode, ES modules, no `any`. Formatting and linting are handled by Biome (`npm run lint:fix`).
- One folder per toolset in `src/tools/`, one file per tool, shared helpers in a `shared.ts` next to them. Keep files short; split a long handler into named helpers. `src/` itself only holds code every tool uses.
- One module per toolset in `src/tools/` (a folder). Tools are declared with `defineTool` and carry an honest `access` level: `read`, `write` or `destructive`.
- Tool names are `snake_case` verbs (`get_`, `list_`, `create_`, `edit_`, `delete_`). Descriptions say what the tool does and any limit or side effect the model should know.
- Do not use `z.record` (it emits `propertyNames`, which some clients reject): use `freeObject`.
- Tools return plain data; caching, formatting and error mapping are done by `defineTool`. Volatile reads belong in `CACHE_POLICY`; writes that cannot change a cached read belong in `WRITES_KEEPING_CACHE`.
- New Discord endpoints must be added to `scripts/coverage.mjs`; `npm run coverage` must stay at 100% of the operations a bot token can call.
- Code, comments, docs and tool text are in English.
- Never commit tokens, personal paths or personal data. A test scans the repository for them.

## Releasing

1. Bump the version in `package.json`, `manifest.json` and `.claude-plugin/*.json` (a test checks they match).
2. Update `CHANGELOG.md`.
3. `npm run verify && npm run bundle` (also run `npm run smoke` against a throwaway server when Discord calls changed) and commit the refreshed `bundle/discord-mcp.mjs`.
4. Tag `vX.Y.Z` and push the tag: the release workflow verifies everything and attaches the MCPB file to a GitHub release.
