import { ChannelType, StageInstancePrivacyLevel } from "discord.js";
import { z } from "zod";
import type { ToolFactory } from "../context.js";
import { guildIdField, reasonField, snowflake } from "../schemas.js";
import { defineTool, ToolError } from "../tooling.js";

export const voiceTools: ToolFactory = ({ resolve }) => [
  defineTool({
    name: "list_voice_states",
    title: "List voice states",
    description: "List who is currently connected to voice channels, with mute/deafen/streaming state.",
    access: "read",
    input: { guild_id: guildIdField, channel_id: snowflake.optional() },
    handler: async ({ guild_id, channel_id }) =>
      resolve
        .guild(guild_id)
        .voiceStates.cache.filter((state) => !channel_id || state.channelId === channel_id)
        .map((state) => ({
          user_id: state.id,
          channel_id: state.channelId,
          server_muted: state.serverMute,
          server_deafened: state.serverDeaf,
          self_muted: state.selfMute,
          self_deafened: state.selfDeaf,
          streaming: state.streaming,
        })),
  }),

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
  }),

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
  }),

  defineTool({
    name: "start_stage_instance",
    title: "Start stage",
    description: "Start a stage (live audio event) in a stage channel.",
    access: "write",
    input: {
      channel_id: snowflake,
      topic: z.string().min(1).max(120),
    },
    handler: async ({ channel_id, topic }) => {
      const channel = await resolve.channel(channel_id);
      if (channel.type !== ChannelType.GuildStageVoice) {
        throw new ToolError(`${channel.name} is not a stage channel.`);
      }
      const instance = await channel.guild.stageInstances.create(channel, {
        topic,
        privacyLevel: StageInstancePrivacyLevel.GuildOnly,
      });
      return { id: instance.id, channel_id: instance.channelId, topic: instance.topic };
    },
  }),

  defineTool({
    name: "end_stage_instance",
    title: "End stage",
    description: "End the running stage of a stage channel.",
    access: "destructive",
    input: { channel_id: snowflake },
    handler: async ({ channel_id }) => {
      const channel = await resolve.channel(channel_id);
      if (channel.type !== ChannelType.GuildStageVoice) {
        throw new ToolError(`${channel.name} is not a stage channel.`);
      }
      await channel.guild.stageInstances.delete(channel);
      return `Ended the stage in ${channel.name}.`;
    },
  }),
];
