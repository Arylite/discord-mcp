import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const getStageInstanceTool = ({ client }: ToolContext) =>
  defineTool({
    name: "get_stage_instance",
    title: "Get stage",
    description: "Get the running stage of a stage channel.",
    access: "read",
    input: { channel_id: snowflake },
    handler: async ({ channel_id }) => client.rest.get(Routes.stageInstance(channel_id)),
  });
