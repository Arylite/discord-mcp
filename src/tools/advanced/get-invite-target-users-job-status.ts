import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { defineTool } from "../../tooling.js";

export const getInviteTargetUsersJobStatusTool = ({ client }: ToolContext) =>
  defineTool({
    name: "get_invite_target_users_job_status",
    title: "Get invite target users job status",
    description:
      "Check the processing status of the last target-users upload of an invite (status 0 unspecified, 1 processing, 2 completed, 3 failed).",
    access: "read",
    input: { code: z.string().min(1) },
    handler: async ({ code }) => client.rest.get(Routes.inviteTargetUsersJobStatus(code)),
  });
