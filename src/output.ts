/** Formats tool results for the model: compact, without null fields, and never larger than maxChars. */

const dropNulls = (_key: string, value: unknown): unknown => (value === null ? undefined : value);

export function formatResult(value: unknown, maxChars: number): string {
  if (value === undefined) return "OK";
  if (typeof value === "string") return truncateText(value, maxChars);

  const json = JSON.stringify(value, dropNulls);
  if (json.length <= maxChars) return json;
  if (Array.isArray(value)) return truncateArray(value, maxChars);
  return (value ? truncateObject(value, maxChars) : undefined) ?? truncateText(json, maxChars);
}

function truncateText(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  const note = `\n[truncated: ${text.length - maxChars} more characters; narrow the request]`;
  return text.slice(0, Math.max(0, maxChars - note.length)) + note;
}

/** Keeps as many whole items as fit, so the model never receives a half-cut JSON object. */
function truncateArray(items: unknown[], maxChars: number): string {
  const note = (shown: number): string =>
    `\n[truncated: showing ${shown} of ${items.length} items; narrow the request with filters or a lower limit]`;

  let low = 0;
  let high = items.length;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    const size = JSON.stringify(items.slice(0, middle), dropNulls).length + note(middle).length;
    if (size <= maxChars) low = middle;
    else high = middle - 1;
  }
  return JSON.stringify(items.slice(0, low), dropNulls) + note(low);
}

/** The path to the array that takes the most room inside nested objects, or undefined when there is none. */
function largestArrayPath(value: unknown, path: string[] = []): string[] | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value) || path.length > 3) return undefined;
  let best: { path: string[]; size: number } | undefined;
  for (const [key, child] of Object.entries(value)) {
    const found = Array.isArray(child) ? [...path, key] : largestArrayPath(child, [...path, key]);
    if (!found) continue;
    const size = JSON.stringify(readPath(value, found.slice(path.length))).length;
    if (!best || size > best.size) best = { path: found, size };
  }
  return best?.path;
}

function readPath(value: unknown, path: string[]): unknown {
  return path.reduce<unknown>((current, key) => (current as Record<string, unknown> | undefined)?.[key], value);
}

function withPath(value: unknown, path: string[], replacement: unknown): unknown {
  const [key, ...rest] = path;
  if (key === undefined) return replacement;
  const object = value as Record<string, unknown>;
  return { ...object, [key]: withPath(object[key], rest, replacement) };
}

/** Cuts the biggest list inside an object and keeps the result valid JSON, with a note saying what was cut. */
function truncateObject(value: object, maxChars: number): string | undefined {
  const path = largestArrayPath(value);
  if (!path) return undefined;
  const items = readPath(value, path) as unknown[];
  const build = (shown: number): string =>
    JSON.stringify(
      {
        ...(withPath(value, path, items.slice(0, shown)) as object),
        truncated: `${path.join(".")}: showing ${shown} of ${items.length}; narrow the request or page with its cursor arguments`,
      },
      dropNulls,
    );
  let low = 0;
  let high = items.length;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (build(middle).length <= maxChars) low = middle;
    else high = middle - 1;
  }
  const out = build(low);
  return out.length <= maxChars ? out : undefined;
}
