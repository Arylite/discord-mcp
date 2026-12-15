import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const removeInviteTargetUserTool = ({ client }: ToolContext) =>
  defineTool({
    name: "remove_invite_target_user",
    title: "Remove invite target user",
    description: "Stop allowing a user to use a targeted invite.",
    access: "write",
    input: { code: z.string().min(1), user_id: snowflake },
    handler: async ({ code, user_id }) => {
      await client.rest.delete(Routes.inviteTargetUser(code, user_id));
      return `Removed ${user_id} from invite ${code}.`;
    },
  });
