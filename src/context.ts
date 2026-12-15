import type { Client } from "discord.js";
import type { ResultCache } from "./cache.js";
import type { Config } from "./config.js";
import type { Logger } from "./logger.js";
import type { Metrics } from "./metrics.js";
import type { Resolvers } from "./resolvers.js";
import type { Tool } from "./tooling.js";

export interface CatalogHit {
  readonly name: string;
  readonly toolset: string;
  readonly access: string;
  readonly description: string;
  readonly arguments: readonly string[];
  /** True when this call added the tool to the client's tool list. */
  readonly newly_loaded: boolean;
}

export interface CatalogSearch {
  readonly query: string;
  /** Exact tool names to load, in addition to the keyword search. */
  readonly names: readonly string[];
  readonly limit: number;
  /** Add the matches to the client's tool list. */
  readonly load: boolean;
}

/** Finds tools by keyword and exposes them to the client on demand. */
export interface ToolCatalog {
  search(request: CatalogSearch): CatalogHit[];
  /** One line per toolset, for hints when a search finds nothing. */
  overview(): { name: string; tools: number; summary: string }[];
  readonly total: number;
}

/** Everything a tool module needs; passed explicitly instead of using globals. */
export interface ToolContext {
  readonly client: Client<true>;
  readonly config: Config;
  readonly resolve: Resolvers;
  readonly cache: ResultCache;
  readonly logger: Logger;
  readonly metrics: Metrics;
  readonly catalog: ToolCatalog;
}

/** A tool module exports one of these. */
export type ToolFactory = (context: ToolContext) => Tool[];
