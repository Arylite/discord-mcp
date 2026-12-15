import type { Client, Guild, GuildBasedChannel, GuildMember, GuildTextBasedChannel, Role } from "discord.js";
import type { GuildAllowlist } from "./access.js";
import { ToolError } from "./tooling.js";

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

  async channel(channelId: string): Promise<GuildBasedChannel> {
    const channel = await this.client.channels.fetch(channelId);
    if (!channel || channel.isDMBased()) {
      throw new ToolError(`Guild channel ${channelId} not found.`);
    }
    return channel;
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

  async role(roleId: string, guildId?: string): Promise<Role> {
    const role = await this.guild(guildId).roles.fetch(roleId);
    if (!role) throw new ToolError(`Role ${roleId} not found.`);
    return role;
  }
}
