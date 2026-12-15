#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { GuildAllowlist, guardRest } from "./access.js";
import { ResultCache } from "./cache.js";
import { loadConfig } from "./config.js";
import { connectDiscord } from "./discord.js";
import { invalidateOnChanges } from "./invalidation.js";
import { createLogger } from "./logger.js";
import { Metrics } from "./metrics.js";
import { Resolvers } from "./resolvers.js";
import { createServer } from "./server.js";

async function main(): Promise<void> {
  const config = loadConfig();
  const log = createLogger(config.logLevel);
  const client = await connectDiscord(config);
  log.info(`Logged in as ${client.user.tag} (${client.guilds.cache.size} guilds)`);

  const allowlist = config.allowedGuilds ? new GuildAllowlist(config.allowedGuilds) : undefined;
  if (allowlist) guardRest(client, allowlist);

  const cache = new ResultCache(config.cacheTtlSeconds * 1000);
  invalidateOnChanges(client, cache);

  const { server, toolNames } = createServer(
    {
      client,
      config,
      cache,
      logger: log,
      metrics: new Metrics(),
      resolve: new Resolvers(client, config.defaultGuildId, allowlist),
    },
    { lazy: !config.eagerTools },
  );
  await server.connect(new StdioServerTransport());
  log.info(
    (config.eagerTools ? `Serving ${toolNames.length} tools` : "Serving tools on demand (search_tools)") +
      `${config.readOnly ? " (read-only mode)" : ""}` +
      `, cache ${cache.enabled ? `${config.cacheTtlSeconds}s` : "off"}` +
      `${config.allowedGuilds ? `, ${config.allowedGuilds.length} allowed guild(s)` : ""}` +
      `${config.requireConfirm ? ", confirmation required for destructive tools" : ""}`,
  );

  const shutdown = async (): Promise<void> => {
    await server.close();
    await client.destroy();
    process.exit(0);
  };
  process.once("SIGINT", () => void shutdown());
  process.once("SIGTERM", () => void shutdown());
}

main().catch((error: unknown) => {
  console.error(`[discord-mcp] ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
