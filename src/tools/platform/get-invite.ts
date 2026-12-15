import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { defineTool } from "../../tooling.js";

export const getInviteTool = ({ client }: ToolContext) =>
  defineTool({
    name: "get_invite",
    title: "Get invite",
    description: "Resolve an invite code to its guild, channel and (optionally) member counts.",
    access: "read",
    input: { code: z.string().min(1) },
    handler: async ({ code }) =>
      client.rest.get(Routes.invite(code), {
        query: new URLSearchParams({ with_counts: "true", with_expiration: "true" }),
      }),
  });
