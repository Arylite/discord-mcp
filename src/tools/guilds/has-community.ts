import { type Guild, GuildFeature } from "discord.js";

export function hasCommunity(guild: Guild): boolean {
  return guild.features.includes(GuildFeature.Community);
}
