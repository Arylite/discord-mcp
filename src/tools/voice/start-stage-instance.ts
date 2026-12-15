import { ChannelType, StageInstancePrivacyLevel } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { channelRef } from "../../schemas.js";
import { defineTool, ToolError } from "../../tooling.js";

export const startStageInstanceTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "start_stage_instance",
    title: "Start stage",
    description: "Start a stage (live audio event) in a stage channel.",
    access: "write",
    input: {
      channel_id: channelRef,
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
  });
