import type { ToolFactory } from "./context.js";
import { advancedTools } from "./tools/advanced/index.js";
import { applicationTools } from "./tools/applications/index.js";
import { autoModTools } from "./tools/automod/index.js";
import { builderTools } from "./tools/builder/index.js";
import { channelTools } from "./tools/channels/index.js";
import { emojiTools } from "./tools/emojis/index.js";
import { eventTools } from "./tools/events/index.js";
import { extendedTools } from "./tools/extended/index.js";
import { guildTools } from "./tools/guilds/index.js";
import { inviteTools } from "./tools/invites/index.js";
import { lookupTools } from "./tools/lookups/index.js";
import { memberTools } from "./tools/members/index.js";
import { messageTools } from "./tools/messages/index.js";
import { platformTools } from "./tools/platform/index.js";
import { rawTools } from "./tools/raw/index.js";
import { roleTools } from "./tools/roles/index.js";
import { systemTools } from "./tools/system/index.js";
import { threadTools } from "./tools/threads/index.js";
import { userTools } from "./tools/users/index.js";
import { voiceTools } from "./tools/voice/index.js";
import { webhookTools } from "./tools/webhooks/index.js";

/**
 * Add a new tool module here and it is exposed automatically.
 * The key is the toolset name accepted by DISCORD_TOOLSETS.
 */
export const TOOLSETS = {
  guilds: guildTools,
  channels: channelTools,
  messages: messageTools,
  threads: threadTools,
  members: memberTools,
  roles: roleTools,
  invites: inviteTools,
  emojis: emojiTools,
  webhooks: webhookTools,
  events: eventTools,
  automod: autoModTools,
  voice: voiceTools,
  users: userTools,
  applications: applicationTools,
  platform: platformTools,
  extended: extendedTools,
  lookups: lookupTools,
  advanced: advancedTools,
  builder: builderTools,
  system: systemTools,
  raw: rawTools,
} as const satisfies Record<string, ToolFactory>;

export type ToolsetName = keyof typeof TOOLSETS;

export const TOOLSET_NAMES = Object.keys(TOOLSETS) as ToolsetName[];

/** Named groups of toolsets, for clients that prefer a small tool list. */
export const PRESETS = {
  core: ["guilds", "channels", "messages", "threads", "members", "roles", "system"],
  moderation: ["guilds", "channels", "messages", "members", "roles", "automod", "voice", "invites", "system"],
  community: [
    "guilds",
    "channels",
    "messages",
    "threads",
    "members",
    "roles",
    "invites",
    "emojis",
    "events",
    "webhooks",
    "builder",
    "system",
  ],
} as const satisfies Record<string, readonly ToolsetName[]>;

/**
 * With DISCORD_ALLOWED_GUILDS set, anything that can reach other guilds or bypass the REST guard is removed:
 * the raw API tools and the tools that create guilds.
 */
export const TOOLSETS_BLOCKED_BY_ALLOWLIST: ReadonlySet<string> = new Set(["raw"]);
export const TOOLS_BLOCKED_BY_ALLOWLIST: ReadonlySet<string> = new Set(["create_guild", "create_guild_from_template"]);

export function selectToolsets(requested: readonly string[] | undefined): ToolsetName[] {
  if (!requested) return TOOLSET_NAMES;

  const selected = new Set<ToolsetName>();
  const unknown: string[] = [];
  for (const name of requested) {
    if (name in PRESETS) {
      for (const member of PRESETS[name as keyof typeof PRESETS]) selected.add(member);
    } else if (name in TOOLSETS) {
      selected.add(name as ToolsetName);
    } else {
      unknown.push(name);
    }
  }
  if (unknown.length > 0) {
    throw new Error(
      `Unknown toolset(s): ${unknown.join(", ")}. Toolsets: ${TOOLSET_NAMES.join(", ")}. ` +
        `Presets: ${Object.keys(PRESETS).join(", ")}. Use "all" for everything.`,
    );
  }
  return [...selected];
}

/** One line per toolset, shown by list_toolsets so a model can pick what to enable. */
export const TOOLSET_SUMMARIES: Readonly<Record<ToolsetName, string>> = {
  guilds: "Server info, settings, templates, widget, bans-independent guild management",
  channels: "Create, edit, order, delete channels and categories; permission overwrites; forums",
  messages: "Read, search, send, edit, delete, pin, react, polls, purge",
  threads: "Create and manage threads and forum posts",
  members: "Look up, edit, kick, ban, time out members; role members",
  roles: "Create, edit, order and assign roles",
  invites: "Create, list and delete invites",
  emojis: "Custom emojis and stickers",
  webhooks: "Create webhooks and post through them",
  events: "Scheduled events",
  automod: "AutoMod rules",
  voice: "Voice states, moving members, stage instances",
  users: "Users, the bot profile and presence, DMs",
  applications: "Slash commands, application emojis, entitlements",
  platform: "Onboarding, welcome screen, soundboard, lobbies, widget settings",
  extended: "Less common endpoints: stickers, integrations, templates, role connections",
  lookups: "Single-object reads by id",
  advanced: "Combined edits, invite target users, platform webhooks",
  builder: "Community mode, server guide, bulk events and emojis, export/import layout, health facts",
  system: "Cache and server statistics",
  raw: "Call any Discord REST endpoint directly",
};
