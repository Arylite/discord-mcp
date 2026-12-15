import { once } from "node:events";
import { Client, Events, GatewayIntentBits, Options } from "discord.js";
import type { Config } from "./config.js";

export async function connectDiscord(config: Config): Promise<Client<true>> {
  const intents = [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildModeration,
    GatewayIntentBits.GuildInvites,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMessageReactions,
  ];
  if (config.privilegedIntents) {
    intents.push(GatewayIntentBits.GuildMembers, GatewayIntentBits.MessageContent);
  }

  const client = new Client({
    intents,
    // The server reads on demand, so keep memory small: no presences or reaction caches, a short message history.
    makeCache: Options.cacheWithLimits({
      ...Options.DefaultMakeCacheSettings,
      MessageManager: 100,
      PresenceManager: 0,
      ReactionManager: 0,
      ReactionUserManager: 0,
    }),
    sweepers: {
      ...Options.DefaultSweeperSettings,
      messages: { interval: 300, lifetime: 1800 },
    },
    rest: { timeout: 20_000, retries: 3 },
  });
  const ready = once(client, Events.ClientReady);
  await client.login(config.token);
  await ready;

  if (!client.isReady()) {
    throw new Error("Discord client failed to become ready");
  }
  return client;
}
