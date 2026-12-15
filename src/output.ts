/** Formats tool results for the model: compact, without null fields, and never larger than maxChars. */

const dropNulls = (_key: string, value: unknown): unknown => (value === null ? undefined : value);

export function formatResult(value: unknown, maxChars: number): string {
  if (value === undefined) return "OK";
  if (typeof value === "string") return truncateText(value, maxChars);

  const json = JSON.stringify(value, dropNulls);
  if (json.length <= maxChars) return json;
  return Array.isArray(value) ? truncateArray(value, maxChars) : truncateText(json, maxChars);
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
