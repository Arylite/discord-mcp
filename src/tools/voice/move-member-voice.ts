import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { defineTool, ToolError } from "../../tooling.js";

export const moveMemberVoiceTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "move_member_voice",
    title: "Move member between voice channels",
    description: "Move a connected member to another voice channel, or disconnect them (channel_id null).",
    access: "destructive",
    input: {
      guild_id: guildIdField,
      user_id: snowflake,
      channel_id: snowflake.nullable().describe("Destination voice channel, or null to disconnect."),
      reason: reasonField,
    },
    handler: async ({ guild_id, user_id, channel_id, reason }) => {
      const member = await resolve.member(user_id, guild_id);
      if (!member.voice.channelId) throw new ToolError(`${member.user.username} is not in a voice channel.`);
      await member.voice.setChannel(channel_id, reason);
      return channel_id ? `Moved ${member.user.username} to ${channel_id}.` : `Disconnected ${member.user.username}.`;
    },
  });
