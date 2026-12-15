import {
  ChannelType,
  type Client,
  type Guild,
  type GuildBasedChannel,
  type GuildMember,
  type GuildTextBasedChannel,
  type Role,
} from "discord.js";
import type { GuildAllowlist } from "./access.js";
import { ToolError } from "./tooling.js";

const SNOWFLAKE = /^\d{17,20}$/;

/** Looks up Discord objects by id and turns misses into errors the model can act on. */
export class Resolvers {
  constructor(
    private readonly client: Client<true>,
    private readonly defaultGuildId: string | undefined,
    private readonly allowlist?: GuildAllowlist,
  ) {}

  /** The guilds this server may use: every guild the bot is in, minus those outside the allowlist. */
  visibleGuilds(): Guild[] {
    const guilds = [...this.client.guilds.cache.values()];
    return this.allowlist ? guilds.filter((guild) => this.allowlist?.has(guild.id)) : guilds;
  }

  guild(guildId?: string): Guild {
    const id = guildId ?? this.defaultGuildId;
    if (id) {
      const guild = this.visibleGuilds().find((candidate) => candidate.id === id);
      if (!guild) throw new ToolError(`The bot is not a member of guild ${id}, or it is not allowed. Use list_guilds.`);
      return guild;
    }

    const guilds = this.visibleGuilds();
    const [only] = guilds;
    if (guilds.length === 1 && only) return only;
    throw new ToolError(
      guilds.length === 0
        ? "The bot is not in any guild. Invite it first."
        : "guild_id is required because the bot is in several guilds. Use list_guilds.",
    );
  }

  /** A channel by id, or by exact name (case-insensitive, a leading # is ignored) when the name is unambiguous. */
  async channel(ref: string, guildId?: string): Promise<GuildBasedChannel> {
    if (!SNOWFLAKE.test(ref)) return this.channelByName(ref, guildId);
    const channel = await this.client.channels.fetch(ref);
    // The REST guard cannot see this: a cached channel is returned without any request.
    if (!channel || channel.isDMBased() || (this.allowlist && !this.allowlist.has(channel.guildId))) {
      throw new ToolError(`Guild channel ${ref} not found.`);
    }
    if (guildId && channel.guildId !== guildId) {
      throw new ToolError(`Channel ${ref} does not belong to guild ${guildId}.`);
    }
    return channel;
  }

  private channelByName(name: string, guildId?: string): GuildBasedChannel {
    const wanted = name.replace(/^#/, "").toLowerCase();
    const guilds = guildId || this.defaultGuildId ? [this.guild(guildId)] : this.visibleGuilds();
    const matches = guilds.flatMap((guild) =>
      [...guild.channels.cache.values()].filter((channel) => channel.name.toLowerCase() === wanted),
    );
    return this.single(matches, "channel", name, (channel) => `${channel.id} (${ChannelType[channel.type]})`);
  }

  private single<T extends { id: string }>(matches: T[], kind: string, name: string, describe: (item: T) => string): T {
    return exactlyOne(matches, kind, name, describe);
  }

  async messageChannel(channelId: string): Promise<GuildTextBasedChannel> {
    const channel = await this.channel(channelId);
    if (!channel.isTextBased()) {
      throw new ToolError(`Channel ${channelId} is not a text channel.`);
    }
    return channel;
  }

  async member(userId: string, guildId?: string): Promise<GuildMember> {
    return this.guild(guildId).members.fetch(userId);
  }

  /** A role by id, or by exact name (case-insensitive; "@everyone" is the guild's everyone role). */
  async role(ref: string, guildId?: string): Promise<Role> {
    const guild = this.guild(guildId);
    if (!SNOWFLAKE.test(ref)) return findRoleByName(guild, ref);
    const role = await guild.roles.fetch(ref);
    if (!role) throw new ToolError(`Role ${ref} not found.`);
    return role;
  }
}

/** The only match, or an error that lists the candidates so the caller can use an id. */
export function exactlyOne<T extends { id: string }>(
  matches: T[],
  kind: string,
  name: string,
  describe: (item: T) => string,
): T {
  const [only] = matches;
  if (matches.length === 1 && only) return only;
  throw new ToolError(
    matches.length === 0
      ? `No ${kind} named "${name}". Use the id, or list the ${kind}s first.`
      : `Several ${kind}s are named "${name}": ${matches.map(describe).join(", ")}. Use the id.`,
  );
}

/** A role by exact name (case-insensitive; "@everyone" is the guild's everyone role); duplicates are an error. */
export function findRoleByName(guild: Guild, ref: string): Role {
  const wanted = ref.replace(/^@(?!everyone$)/, "").toLowerCase();
  if (wanted === "@everyone") return guild.roles.everyone;
  const matches = [...guild.roles.cache.values()].filter((role) => role.name.toLowerCase() === wanted);
  return exactlyOne(matches, "role", ref, (role) => role.id);
}
