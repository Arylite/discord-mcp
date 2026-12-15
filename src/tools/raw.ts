import { z } from "zod";
import type { ToolFactory } from "../context.js";
import { freeObject } from "../schemas.js";
import { defineTool, ToolError } from "../tooling.js";

/**
 * Escape hatches for any Discord REST endpoint, including ones added after this server was written.
 * Prefer the typed tools; they validate input and shape the output.
 */

const path = z
  .string()
  .regex(/^\/[A-Za-z0-9_\-/@.]*$/, "must start with / and contain only path characters")
  .describe("Path relative to the API root, e.g. /guilds/123/preview. Do not include /api/v10.");

const query = freeObject.optional().describe("Query string parameters.");

function toSearchParams(query: Record<string, unknown> | undefined): URLSearchParams | undefined {
  if (!query) return undefined;
  return new URLSearchParams(Object.entries(query).map(([key, value]) => [key, String(value)]));
}

function assertSafePath(value: string): `/${string}` {
  if (value.includes("..") || value.startsWith("//")) throw new ToolError("Invalid path.");
  return value as `/${string}`;
}

export const rawTools: ToolFactory = ({ client }) => [
  defineTool({
    name: "discord_api_get",
    title: "Raw Discord API GET",
    description: "Call any Discord REST endpoint with GET using the bot token. Read-only.",
    access: "read",
    input: { path, query },
    handler: async (args) =>
      client.rest.get(assertSafePath(args.path), {
        query: toSearchParams(args.query),
      }),
  }),

  defineTool({
    name: "discord_api_request",
    title: "Raw Discord API request",
    description:
      "Call any Discord REST endpoint with POST, PUT, PATCH or DELETE using the bot token. Can modify or delete anything the bot is allowed to: use a typed tool when one exists.",
    access: "destructive",
    input: {
      method: z.enum(["POST", "PUT", "PATCH", "DELETE"]),
      path,
      query,
      body: z.union([freeObject, z.array(z.unknown())]).optional(),
      reason: z.string().max(512).optional().describe("Audit log reason."),
    },
    handler: async (args) => {
      const options = {
        body: args.body,
        reason: args.reason,
        query: toSearchParams(args.query),
      };
      const route = assertSafePath(args.path);
      switch (args.method) {
        case "POST":
          return client.rest.post(route, options);
        case "PUT":
          return client.rest.put(route, options);
        case "PATCH":
          return client.rest.patch(route, options);
        case "DELETE":
          return client.rest.delete(route, options);
      }
    },
  }),
];
