import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const deleteIntegrationTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "delete_integration",
    title: "Delete integration",
    description: "Remove an integration (and its bot or connection) from a guild.",
    access: "destructive",
    input: { guild_id: guildIdField, integration_id: snowflake, reason: reasonField },
    handler: async ({ guild_id, integration_id, reason }) => {
      await client.rest.delete(Routes.guildIntegration(resolve.guild(guild_id).id, integration_id), { reason });
      return `Deleted integration ${integration_id}.`;
    },
  });
