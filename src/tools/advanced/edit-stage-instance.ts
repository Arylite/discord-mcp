import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { reasonField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const editStageInstanceTool = ({ client }: ToolContext) =>
  defineTool({
    name: "edit_stage_instance",
    title: "Edit stage",
    description: "Change the topic of a running stage.",
    access: "write",
    input: { channel_id: snowflake, topic: z.string().min(1).max(120), reason: reasonField },
    handler: async ({ channel_id, topic, reason }) =>
      client.rest.patch(Routes.stageInstance(channel_id), { body: { topic }, reason }),
  });
