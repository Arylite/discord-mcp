import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { defineTool, ToolError } from "../../tooling.js";

export const setMemberVoiceStateTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "set_member_voice_state",
    title: "Server mute/deafen member",
    description: "Server-mute and/or server-deafen a member who is connected to voice.",
    access: "write",
    input: {
      guild_id: guildIdField,
      user_id: snowflake,
      mute: z.boolean().optional(),
      deafen: z.boolean().optional(),
      reason: reasonField,
    },
    handler: async ({ guild_id, user_id, mute, deafen, reason }) => {
      const member = await resolve.member(user_id, guild_id);
      if (!member.voice.channelId) throw new ToolError(`${member.user.username} is not in a voice channel.`);
      if (mute !== undefined) await member.voice.setMute(mute, reason);
      if (deafen !== undefined) await member.voice.setDeaf(deafen, reason);
      return { user_id, server_muted: member.voice.serverMute, server_deafened: member.voice.serverDeaf };
    },
  });
