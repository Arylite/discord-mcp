import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { freeObject, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const createLobbyTool = ({ client }: ToolContext) =>
  defineTool({
    name: "create_lobby",
    title: "Create lobby",
    description: "Create a lobby (Social SDK) with optional metadata, initial members and idle timeout.",
    access: "write",
    input: {
      metadata: freeObject.optional().describe("String key/value metadata."),
      members: z
        .array(z.object({ id: snowflake, metadata: freeObject.optional(), flags: z.number().int().optional() }))
        .max(25)
        .optional(),
      idle_timeout_seconds: z.number().int().min(5).max(604800).optional(),
    },
    handler: async (body) => client.rest.post(Routes.lobbies(), { body }),
  });
