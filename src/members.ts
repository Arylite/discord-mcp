import type { Guild } from "discord.js";

const PAGE = 1000;

/**
 * Every member of the guild, read page by page over REST. Unlike the gateway request behind members.fetch(),
 * this has no once-per-30-seconds limit per guild. Needs the Server Members privileged intent.
 */
export async function fetchAllMembers(guild: Guild) {
  let after: string | undefined;
  for (;;) {
    const page = await guild.members.list({ limit: PAGE, ...(after ? { after } : {}), cache: true });
    const last = page.last();
    if (!last || page.size < PAGE) break;
    after = last.id;
  }
  return guild.members.cache;
}
