import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { defineTool } from "../../tooling.js";

export const getInviteTargetUsersTool = ({ client }: ToolContext) =>
  defineTool({
    name: "get_invite_target_users",
    title: "Get invite target users",
    description: "Read the list of users allowed to use a targeted invite.",
    access: "read",
    input: { code: z.string().min(1) },
    handler: async ({ code }) => client.rest.get(Routes.inviteTargetUsers(code)),
  });
