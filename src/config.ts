import { z } from "zod";
import type { LogLevel } from "./logger.js";

const envSchema = z.object({
  DISCORD_TOKEN: z.string({ error: "DISCORD_TOKEN is required" }).min(1, "DISCORD_TOKEN is required"),
  DISCORD_GUILD_ID: z
    .string()
    .regex(/^\d{17,20}$/, "DISCORD_GUILD_ID must be a Discord snowflake")
    .optional(),
  DISCORD_READ_ONLY: z.stringbool().default(false),
  DISCORD_PRIVILEGED_INTENTS: z.stringbool().default(true),
  DISCORD_TOOLSETS: z.string().optional(),
  DISCORD_EAGER_TOOLS: z.stringbool().default(false),
  DISCORD_CACHE_TTL_SECONDS: z.coerce.number().int().min(0).max(3600).default(30),
  DISCORD_ALLOWED_GUILDS: z.string().optional(),
  DISCORD_REQUIRE_CONFIRM: z.stringbool().default(false),
  DISCORD_LOG_LEVEL: z.enum(["silent", "error", "info", "debug"]).default("info"),
  DISCORD_MAX_OUTPUT_CHARS: z.coerce.number().int().min(1000).max(500_000).default(50_000),
});

export interface Config {
  /** Bot token from the Discord developer portal. */
  readonly token: string;
  /** Guild used when a tool call does not specify `guild_id`. */
  readonly defaultGuildId: string | undefined;
  /** When true, only tools that do not modify anything are exposed. */
  readonly readOnly: boolean;
  /** Request the GuildMembers and MessageContent intents (must be enabled in the developer portal). */
  readonly privilegedIntents: boolean;
  /** Optional limit on which toolsets or presets can ever be found; undefined means all of them. */
  readonly toolsets: readonly string[] | undefined;
  /** List every tool at startup instead of loading on demand, for clients that ignore tool list updates. */
  readonly eagerTools: boolean;
  /** Default lifetime of cached read results, in seconds. 0 disables the cache. */
  readonly cacheTtlSeconds: number;
  /** When set, the server only touches these guilds (best effort for archived threads and DMs). */
  readonly allowedGuilds: readonly string[] | undefined;
  /** Destructive tools do nothing until called again with `confirm: true`. */
  readonly requireConfirm: boolean;
  readonly logLevel: LogLevel;
  /** Tool results longer than this are truncated (lists are cut item by item). */
  readonly maxOutputChars: number;
}

function parseToolsets(value: string | undefined): readonly string[] | undefined {
  const names = (value ?? "")
    .split(",")
    .map((name) => name.trim().toLowerCase())
    .filter(Boolean);
  return names.length === 0 || names.includes("all") ? undefined : names;
}

function parseGuildList(value: string | undefined): readonly string[] | undefined {
  const ids = (value ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
  const invalid = ids.filter((id) => !/^\d{17,20}$/.test(id));
  if (invalid.length > 0)
    throw new Error(`Invalid configuration:\n  - DISCORD_ALLOWED_GUILDS: not a snowflake: ${invalid.join(", ")}`);
  return ids.length === 0 ? undefined : ids;
}

/** MCP clients often pass unset variables as empty strings; treat those as "not set". */
function withoutEmptyValues(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  // Also drops placeholders a client failed to substitute, such as "${user_config.guild_id}".
  const isUnset = (value: string | undefined): boolean =>
    value === undefined || value.trim() === "" || /^\$\{[^}]*\}$/.test(value.trim());
  return Object.fromEntries(Object.entries(env).filter(([, value]) => !isUnset(value)));
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = envSchema.safeParse(withoutEmptyValues(env));
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`).join("\n");
    throw new Error(`Invalid configuration:\n${details}`);
  }
  const values = parsed.data;
  const allowedGuilds = parseGuildList(values.DISCORD_ALLOWED_GUILDS);
  if (allowedGuilds && values.DISCORD_GUILD_ID && !allowedGuilds.includes(values.DISCORD_GUILD_ID)) {
    throw new Error("Invalid configuration:\n  - DISCORD_GUILD_ID must be one of DISCORD_ALLOWED_GUILDS");
  }
  return {
    allowedGuilds,
    requireConfirm: values.DISCORD_REQUIRE_CONFIRM,
    logLevel: values.DISCORD_LOG_LEVEL,
    token: values.DISCORD_TOKEN,
    defaultGuildId: values.DISCORD_GUILD_ID,
    readOnly: values.DISCORD_READ_ONLY,
    privilegedIntents: values.DISCORD_PRIVILEGED_INTENTS,
    toolsets: parseToolsets(values.DISCORD_TOOLSETS),
    eagerTools: values.DISCORD_EAGER_TOOLS,
    cacheTtlSeconds: values.DISCORD_CACHE_TTL_SECONDS,
    maxOutputChars: values.DISCORD_MAX_OUTPUT_CHARS,
  };
}
