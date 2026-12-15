import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ToolContext, ToolFactory } from "./context.js";
import type { ToolRuntime } from "./tooling.js";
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
const TOOLSETS = {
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

type ToolsetName = keyof typeof TOOLSETS;

export const TOOLSET_NAMES = Object.keys(TOOLSETS) as ToolsetName[];

/** Named groups of toolsets, for clients that prefer a small tool list. */
const PRESETS = {
  core: ["guilds", "channels", "messages", "threads", "members", "roles", "system"],
  moderation: ["guilds", "channels", "messages", "members", "roles", "automod", "voice", "system"],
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
const TOOLSETS_BLOCKED_BY_ALLOWLIST: ReadonlySet<string> = new Set(["raw"]);
const TOOLS_BLOCKED_BY_ALLOWLIST: ReadonlySet<string> = new Set(["create_guild", "create_guild_from_template"]);

function selectToolsets(requested: readonly string[] | undefined): ToolsetName[] {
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

export function createServer(context: ToolContext): { server: McpServer; toolNames: string[] } {
  const server = new McpServer({ name: "discord-mcp", version: "1.1.0" });

  const { config } = context;
  const tools = selectToolsets(config.toolsets)
    .filter((name) => !(config.allowedGuilds && TOOLSETS_BLOCKED_BY_ALLOWLIST.has(name)))
    .flatMap((name) => TOOLSETS[name](context))
    .filter((tool) => !config.readOnly || tool.access === "read")
    .filter((tool) => !(config.allowedGuilds && TOOLS_BLOCKED_BY_ALLOWLIST.has(tool.name)));
  const runtime: ToolRuntime = {
    cache: context.cache,
    maxOutputChars: config.maxOutputChars,
    requireConfirm: config.requireConfirm,
    logger: context.logger,
    metrics: context.metrics,
  };
  for (const tool of tools) tool.register(server, runtime);

  return { server, toolNames: tools.map((tool) => tool.name) };
}
