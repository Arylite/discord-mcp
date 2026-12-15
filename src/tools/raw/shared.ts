import { z } from "zod";
import { freeObject } from "../../schemas.js";
import { ToolError } from "../../tooling.js";

/**
 * Escape hatches for any Discord REST endpoint, including ones added after this server was written.
 * Prefer the typed tools; they validate input and shape the output.
 */

export const path = z
  .string()
  .regex(/^\/[A-Za-z0-9_\-/@.]*$/, "must start with / and contain only path characters")
  .describe("Path relative to the API root, e.g. /guilds/123/preview. Do not include /api/v10.");

export const query = freeObject.optional().describe("Query string parameters.");

export function toSearchParams(query: Record<string, unknown> | undefined): URLSearchParams | undefined {
  if (!query) return undefined;
  return new URLSearchParams(Object.entries(query).map(([key, value]) => [key, String(value)]));
}

export function assertSafePath(value: string): `/${string}` {
  if (value.includes("..") || value.startsWith("//")) throw new ToolError("Invalid path.");
  return value as `/${string}`;
}
