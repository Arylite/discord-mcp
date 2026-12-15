import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { MAX_TARGET_USERS } from "./shared.js";

export const setInviteTargetUsersTool = ({ client }: ToolContext) =>
  defineTool({
    name: "set_invite_target_users",
    title: "Set invite target users",
    description:
      "Restrict an invite to a list of users (replaces the current list). Uploads a CSV with a user_id header. Needs to be the inviter or have Manage Server.",
    access: "write",
    input: { code: z.string().min(1), user_ids: z.array(snowflake).min(1).max(MAX_TARGET_USERS) },
    handler: async ({ code, user_ids }) => {
      const csv = `user_id\n${user_ids.join("\n")}\n`;
      await client.rest.put(Routes.inviteTargetUsers(code), {
        files: [
          { name: "target_users.csv", key: "target_users_file", contentType: "text/csv", data: Buffer.from(csv) },
        ],
      });
      return `Invite ${code} is now restricted to ${user_ids.length} users. Use get_invite_target_users_job_status to follow processing.`;
    },
  });
