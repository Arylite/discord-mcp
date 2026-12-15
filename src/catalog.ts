import type { Tool } from "./tooling.js";

export interface CatalogEntry {
  readonly tool: Tool;
  readonly toolset: string;
  readonly summary: string;
}

/** Words that say nothing about which tool is wanted. */
const STOP_WORDS = new Set([
  "the",
  "an",
  "of",
  "to",
  "in",
  "on",
  "for",
  "my",
  "me",
  "all",
  "how",
  "do",
  "can",
  "is",
  "this",
  "that",
  "with",
  "and",
  "or",
  "by",
  "from",
  "it",
  "its",
  "be",
  "are",
  "was",
  "want",
  "need",
  "please",
  "a",
]);

/** What people say, mapped to what the tools are called. A match through a synonym counts a little less. */
const SYNONYMS: Readonly<Record<string, readonly string[]>> = {
  server: ["guild"],
  guild: ["server"],
  category: ["channel"],
  rename: ["edit"],
  change: ["edit"],
  modify: ["edit"],
  update: ["edit"],
  remove: ["delete"],
  erase: ["delete"],
  make: ["create"],
  new: ["create"],
  private: ["permission"],
  public: ["permission"],
  hide: ["permission"],
  hidden: ["permission"],
  visible: ["permission"],
  access: ["permission"],
  see: ["permission"],
  view: ["permission"],
  who: ["audit"],
  history: ["audit"],
  log: ["audit"],
  mute: ["timeout"],
  silence: ["timeout"],
  bot: ["integration", "member"],
  rule: ["verification"],
  screening: ["verification"],
  icon: ["guild"],
  banner: ["guild"],
  announce: ["send", "crosspost"],
  announcement: ["crosspost"],
  dm: ["direct"],
  invite: ["invite"],
  overview: ["info"],
  ban: ["ban"],
  kick: ["kick"],
};

/** Lowercase words, with a trailing plural "s" removed so "channels" finds "channel". */
function words(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 1)
    .map((word) => (word.length > 3 && word.endsWith("s") ? word.slice(0, -1) : word));
}

interface Indexed {
  readonly entry: CatalogEntry;
  readonly name: string[];
  readonly title: Set<string>;
  readonly toolset: Set<string>;
  readonly description: Set<string>;
}

function index(entry: CatalogEntry): Indexed {
  return {
    entry,
    name: words(entry.tool.name),
    title: new Set(words(entry.tool.title)),
    toolset: new Set(words(entry.toolset)),
    description: new Set(words(entry.tool.description)),
  };
}

/** How much a word tells tools apart: rare words weigh more than "channel" or "edit". */
function rarity(indexed: readonly Indexed[], word: string): number {
  const uses = indexed.filter((tool) =>
    tool.name.some((part) => part === word || (word.length >= 3 && part.startsWith(word))),
  ).length;
  return Math.log(1 + indexed.length / (1 + uses));
}

function scoreWord(tool: Indexed, word: string): number {
  let points = 0;
  if (tool.name.includes(word)) points += 4;
  else if (word.length >= 3 && tool.name.some((part) => part.startsWith(word))) points += 2;
  if (tool.title.has(word)) points += 2;
  if (tool.toolset.has(word)) points += 1;
  if (tool.description.has(word)) points += 1;
  return points;
}

/** The query words without filler, each with a weight: 1 for what was typed, less for its synonyms. */
function queryTerms(query: string): Map<string, number> {
  const terms = new Map<string, number>();
  const add = (word: string, weight: number) => terms.set(word, Math.max(terms.get(word) ?? 0, weight));
  for (const word of words(query)) {
    if (STOP_WORDS.has(word)) continue;
    add(word, 1);
    for (const synonym of SYNONYMS[word] ?? []) add(synonym, 0.6);
  }
  return terms;
}

/** Tools matching the keywords, best first. A query equal to a tool name always puts that tool first. */
export function rankTools(entries: readonly CatalogEntry[], query: string, limit: number): CatalogEntry[] {
  const terms = queryTerms(query);
  const exact = query.trim().toLowerCase().replaceAll(" ", "_");
  const indexed = entries.map(index);
  const weights = new Map([...terms].map(([word, weight]) => [word, weight * rarity(indexed, word)]));
  return (
    indexed
      .map((tool) => ({
        tool,
        score:
          tool.entry.tool.name === exact
            ? 1000
            : [...weights].reduce((sum, [word, weight]) => sum + scoreWord(tool, word) * weight, 0),
      }))
      .filter(({ score }) => score > 0)
      // Ties: the tool whose name is mostly the query (fewer extra words) first, then alphabetical.
      .sort(
        (a, b) =>
          b.score - a.score ||
          a.tool.name.length - b.tool.name.length ||
          a.tool.entry.tool.name.localeCompare(b.tool.entry.tool.name),
      )
      .slice(0, limit)
      .map(({ tool }) => tool.entry)
  );
}
