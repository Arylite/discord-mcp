import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { serializeMember } from "../../serializers.js";
import { defineTool } from "../../tooling.js";
import { MAX_TIMEOUT_MINUTES } from "./shared.js";

export const timeoutMemberTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "timeout_member",
    title: "Timeout member",
    description: "Temporarily mute a member (cannot talk, react or join voice). Use 0 minutes to remove a timeout.",
    access: "destructive",
    input: {
      guild_id: guildIdField,
      user_id: snowflake,
      minutes: z.number().int().min(0).max(MAX_TIMEOUT_MINUTES),
      reason: reasonField,
    },
    handler: async ({ guild_id, user_id, minutes, reason }) => {
      const member = await resolve.member(user_id, guild_id);
      return serializeMember(await member.timeout(minutes === 0 ? null : minutes * 60_000, reason));
    },
  });
