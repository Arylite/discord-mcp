import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const setVoiceChannelStatusTool = ({ client }: ToolContext) =>
  defineTool({
    name: "set_voice_channel_status",
    title: "Set voice channel status",
    description: "Set the short status text shown under a voice channel's name (empty string clears it).",
    access: "write",
    input: { channel_id: snowflake, status: z.string().max(500) },
    handler: async ({ channel_id, status }) => {
      await client.rest.put(Routes.channelVoiceStatus(channel_id), { body: { status } });
      return "Voice channel status updated.";
    },
  });
