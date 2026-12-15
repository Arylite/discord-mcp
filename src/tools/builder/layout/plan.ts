import type { Guild } from "discord.js";
import { ToolError } from "../../../tooling.js";
import { COMMUNITY_ONLY_KINDS } from "../../channels/channel-kinds.js";
import { hasCommunity } from "../../guilds/has-community.js";
import { assertRoomBelow } from "../../roles/arrange-roles-below.js";
import type { ApplyOptions, CategorySpec, ChannelSpec, Layout, RoleSpec } from "./schema.js";

export interface Plan {
  readonly categories: CategorySpec[];
  readonly newRoles: RoleSpec[];
  readonly reusedRoles: string[];
  readonly existingRoles: Map<string, string>;
  readonly downgraded: string[];
}

/** Checks a layout against the guild without touching it, so a bad layout fails before anything is created. */
export function planLayout(guild: Guild, layout: Layout, options: ApplyOptions): Plan {
  const downgraded: string[] = [];
  const categories = downgradeKinds(guild, layout.categories, options, downgraded);

  const existingRoles = new Map(guild.roles.cache.map((role) => [role.name.toLowerCase(), role.id]));
  const wanted = layout.roles ?? [];
  const newRoles = wanted.filter((role) => !existingRoles.has(role.name.toLowerCase()));
  const reusedRoles = wanted.filter((role) => existingRoles.has(role.name.toLowerCase())).map((role) => role.name);

  assertOverwriteRolesExist(
    categories,
    new Set([...existingRoles.keys(), ...newRoles.map((r) => r.name.toLowerCase())]),
  );
  assertWithinLimits(guild, categories, newRoles.length);
  const botTop = guild.members.me?.roles.highest.position;
  if (newRoles.length > 0 && botTop) assertRoomBelow(newRoles.length, botTop, "the bot's highest role");
  return { categories, newRoles, reusedRoles, existingRoles, downgraded };
}

function downgradeKinds(guild: Guild, categories: CategorySpec[], options: ApplyOptions, downgraded: string[]) {
  const community = hasCommunity(guild);
  return categories.map((category) => ({
    ...category,
    channels: category.channels.map((channel): ChannelSpec => {
      const fallback = COMMUNITY_ONLY_KINDS[channel.kind];
      if (!fallback || community) return channel;
      if (!options.downgradeKinds) {
        throw new ToolError(
          `Channel "${channel.name}" is a ${channel.kind} channel, which needs the Community feature. ` +
            "Nothing was created. Enable community mode, or allow downgrading these channels.",
        );
      }
      downgraded.push(`${channel.name}: ${channel.kind} -> ${fallback}`);
      return { ...channel, kind: fallback };
    }),
  }));
}

function assertOverwriteRolesExist(categories: CategorySpec[], knownRoles: Set<string>): void {
  const known = new Set([...knownRoles, "@everyone"]);
  for (const specs of categories.flatMap((c) => [c.permissions, ...c.channels.map((ch) => ch.permissions)])) {
    for (const overwrite of specs ?? []) {
      if (!known.has(overwrite.role.toLowerCase())) {
        throw new ToolError(
          `A permission overwrite names the role "${overwrite.role}", which does not exist and is not in the layout.`,
        );
      }
    }
  }
}

const MAX_CHANNELS = 500;
const MAX_ROLES = 250;

/** Discord's per-guild limits, checked up front so an oversized layout fails before anything is created. */
function assertWithinLimits(guild: Guild, categories: CategorySpec[], newRoles: number): void {
  const newChannels = categories.reduce((sum, category) => sum + category.channels.length + (category.name ? 1 : 0), 0);
  if (guild.channels.cache.filter((channel) => !channel.isThread()).size + newChannels > MAX_CHANNELS) {
    throw new ToolError(`The layout would exceed Discord's limit of ${MAX_CHANNELS} channels. Nothing was created.`);
  }
  if (guild.roles.cache.size + newRoles > MAX_ROLES) {
    throw new ToolError(`The layout would exceed Discord's limit of ${MAX_ROLES} roles. Nothing was created.`);
  }
}
