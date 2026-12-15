import { type Client, RequestMethod } from "discord.js";

/**
 * Restricts the server to a set of guilds.
 *
 * Enforced where every request passes (the REST client), so no tool can bypass it:
 * - `/guilds/{id}/...` is checked directly;
 * - `/applications/{app}/guilds/{id}/...` and leaving a guild are checked directly;
 * - changing an invite looks up the guild it belongs to first;
 * - `/channels/{id}/...` is checked through the channel cache (guild channels and active threads are cached).
 *   Archived threads and DMs are not in the cache and are let through: this is best effort for those two cases.
 */
export class GuildAllowlist {
  private readonly ids: ReadonlySet<string>;

  constructor(ids: readonly string[]) {
    this.ids = new Set(ids);
  }

  has(guildId: string): boolean {
    return this.ids.has(guildId);
  }

  assert(guildId: string): void {
    if (!this.has(guildId)) {
      throw new Error(
        `Guild ${guildId} is not allowed (DISCORD_ALLOWED_GUILDS restricts the guilds this server can use).`,
      );
    }
  }
}

const GUILD_ROUTE = /^\/guilds\/(\d{17,20})(?:\/|$)/;
const CHANNEL_ROUTE = /^\/channels\/(\d{17,20})(?:\/|$)/;
// Application commands of one guild, and leaving a guild.
const APPLICATION_GUILD_ROUTE = /^\/applications\/(?:\d{17,20}|@me)\/guilds\/(\d{17,20})(?:\/|$)/;
const LEAVE_ROUTE = /^\/users\/@me\/guilds\/(\d{17,20})(?:\/|$)/;
const INVITE_ROUTE = /^\/invites\/([^/?]+)/;

/** Rejects any REST request that targets a guild outside the allowlist. */
export function guardRest(client: Client, allowlist: GuildAllowlist): void {
  const rest = client.rest;
  const request = rest.request.bind(rest);
  rest.request = async (options) => {
    const route = options.fullRoute;
    const guildId =
      GUILD_ROUTE.exec(route)?.[1] ?? APPLICATION_GUILD_ROUTE.exec(route)?.[1] ?? LEAVE_ROUTE.exec(route)?.[1];
    if (guildId) allowlist.assert(guildId);
    // An invite code does not say which guild it belongs to: look it up before changing it.
    const code = INVITE_ROUTE.exec(route)?.[1];
    if (code && options.method !== RequestMethod.Get) {
      const invite = (await request({ fullRoute: `/invites/${code}`, method: RequestMethod.Get })) as {
        guild?: { id?: string };
      };
      if (invite.guild?.id) allowlist.assert(invite.guild.id);
    }
    const channelId = CHANNEL_ROUTE.exec(route)?.[1];
    const channel = channelId ? client.channels.cache.get(channelId) : undefined;
    if (channel && "guildId" in channel && typeof channel.guildId === "string") allowlist.assert(channel.guildId);
    return request(options);
  };
}
