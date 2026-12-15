import type { Tool } from "./tooling.js";

export interface CatalogEntry {
  readonly tool: Tool;
  readonly toolset: string;
  readonly summary: string;
}

/** Lowercase words, with a trailing plural "s" removed so "channels" finds "channel". */
function words(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 1)
    .map((word) => (word.length > 3 && word.endsWith("s") ? word.slice(0, -1) : word));
}

function score(entry: CatalogEntry, query: readonly string[]): number {
  const name = new Set(words(entry.tool.name));
  const title = new Set(words(entry.tool.title));
  const toolset = new Set(words(entry.toolset));
  const description = new Set([...words(entry.tool.description), ...words(entry.summary)]);
  const nameWords = [...name];
  let total = 0;
  for (const word of query) {
    if (name.has(word)) total += 4;
    else if (word.length >= 3 && nameWords.some((candidate) => candidate.startsWith(word))) total += 2;
    if (title.has(word)) total += 2;
    if (toolset.has(word)) total += 2;
    if (description.has(word)) total += 1;
  }
  return total;
}

/** Tools matching the keywords, best first. A query equal to a tool name always puts that tool first. */
export function rankTools(entries: readonly CatalogEntry[], query: string, limit: number): CatalogEntry[] {
  const wanted = words(query);
  const exact = query.trim().toLowerCase().replaceAll(" ", "_");
  return (
    entries
      .map((entry) => ({
        entry,
        score: entry.tool.name === exact ? 1000 : wanted.length === 0 ? 0 : score(entry, wanted),
      }))
      .filter(({ score: points }) => points > 0)
      // Ties: the tool whose name is mostly the query (fewer extra words) first, then alphabetical.
      .sort(
        (a, b) =>
          b.score - a.score ||
          words(a.entry.tool.name).length - words(b.entry.tool.name).length ||
          a.entry.tool.name.localeCompare(b.entry.tool.name),
      )
      .slice(0, limit)
      .map(({ entry }) => entry)
  );
}
