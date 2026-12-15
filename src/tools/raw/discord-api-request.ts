import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { freeObject } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { assertSafePath, path, query, toSearchParams } from "./shared.js";

export const discordApiRequestTool = ({ client }: ToolContext) =>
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
  });
