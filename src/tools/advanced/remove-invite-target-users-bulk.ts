import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { MAX_TARGET_USERS } from "./shared.js";

export const removeInviteTargetUsersBulkTool = ({ client }: ToolContext) =>
  defineTool({
    name: "remove_invite_target_users_bulk",
    title: "Remove many invite target users",
    description: "Stop allowing up to 1000 users to use a targeted invite.",
    access: "write",
    input: { code: z.string().min(1), user_ids: z.array(snowflake).min(1).max(MAX_TARGET_USERS) },
    handler: async ({ code, user_ids }) => {
      await client.rest.post(Routes.inviteTargetUsersBulkDelete(code), { body: { user_ids } });
      return `Removed ${user_ids.length} users from invite ${code}.`;
    },
  });
