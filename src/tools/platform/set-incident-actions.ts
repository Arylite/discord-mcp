import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const setIncidentActionsTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "set_incident_actions",
    title: "Set raid protection",
    description:
      "Temporarily disable invites and/or DMs from guild members (raid protection). Pass an ISO date up to 24h ahead, or null to re-enable.",
    access: "write",
    input: {
      guild_id: guildIdField,
      invites_disabled_until: z.iso.datetime({ offset: true }).nullable().optional(),
      dms_disabled_until: z.iso.datetime({ offset: true }).nullable().optional(),
    },
    handler: async ({ guild_id, ...body }) =>
      client.rest.put(Routes.guildIncidentActions(resolve.guild(guild_id).id), { body }),
  });
