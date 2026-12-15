import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const addInviteTargetUserTool = ({ client }: ToolContext) =>
  defineTool({
    name: "add_invite_target_user",
    title: "Add invite target user",
    description: "Allow one more user to use a targeted invite.",
    access: "write",
    input: { code: z.string().min(1), user_id: snowflake },
    handler: async ({ code, user_id }) => {
      await client.rest.put(Routes.inviteTargetUser(code, user_id));
      return `Allowed ${user_id} to use invite ${code}.`;
    },
  });
