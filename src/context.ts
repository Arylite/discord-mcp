import type { Client } from "discord.js";
import type { ResultCache } from "./cache.js";
import type { Config } from "./config.js";
import type { Logger } from "./logger.js";
import type { Metrics } from "./metrics.js";
import type { Resolvers } from "./resolvers.js";
import type { Tool } from "./tooling.js";

export interface ToolsetInfo {
  readonly name: string;
  readonly enabled: boolean;
  readonly tools: number;
  readonly summary: string;
}

/** Lets a tool inspect and extend the set of tools the server exposes (dynamic mode). */
export interface ToolsetController {
  list(): ToolsetInfo[];
  readonly presets: Readonly<Record<string, readonly string[]>>;
  /** Accepts toolset and preset names; throws for unknown ones. */
  enable(names: readonly string[]): { already_enabled: string[]; added_tools: string[] };
}

/** Everything a tool module needs; passed explicitly instead of using globals. */
export interface ToolContext {
  readonly client: Client<true>;
  readonly config: Config;
  readonly resolve: Resolvers;
  readonly cache: ResultCache;
  readonly logger: Logger;
  readonly metrics: Metrics;
  readonly toolsets: ToolsetController;
}

/** A tool module exports one of these. */
export type ToolFactory = (context: ToolContext) => Tool[];
