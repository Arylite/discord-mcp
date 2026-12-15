import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { serializeMember } from "../../serializers.js";
import { defineTool } from "../../tooling.js";

export const setNicknameTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "set_nickname",
    title: "Set nickname",
    description: "Change a member's nickname. Pass null to reset it.",
    access: "write",
    input: {
      guild_id: guildIdField,
      user_id: snowflake,
      nickname: z.string().max(32).nullable(),
      reason: reasonField,
    },
    handler: async ({ guild_id, user_id, nickname, reason }) => {
      const member = await resolve.member(user_id, guild_id);
      return serializeMember(await member.setNickname(nickname, reason));
    },
  });
