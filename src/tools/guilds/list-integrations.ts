import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const listIntegrationsTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "list_integrations",
    title: "List integrations",
    description: "List the integrations (bots, Twitch, YouTube...) connected to a guild.",
    access: "read",
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) =>
      (await resolve.guild(guild_id).fetchIntegrations()).map((integration) => ({
        id: integration.id,
        name: integration.name,
        type: integration.type,
        enabled: integration.enabled,
      })),
  });
