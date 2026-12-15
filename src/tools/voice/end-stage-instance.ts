import { ChannelType } from "discord.js";
import type { ToolContext } from "../../context.js";
import { channelRef } from "../../schemas.js";
import { defineTool, ToolError } from "../../tooling.js";

export const endStageInstanceTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "end_stage_instance",
    title: "End stage",
    description: "End the running stage of a stage channel.",
    access: "destructive",
    input: { channel_id: channelRef },
    handler: async ({ channel_id }) => {
      const channel = await resolve.channel(channel_id);
      if (channel.type !== ChannelType.GuildStageVoice) {
        throw new ToolError(`${channel.name} is not a stage channel.`);
      }
      await channel.guild.stageInstances.delete(channel);
      return `Ended the stage in ${channel.name}.`;
    },
  });
