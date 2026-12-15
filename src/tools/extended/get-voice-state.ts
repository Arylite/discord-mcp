import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { guildIdField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const getVoiceStateTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "get_voice_state",
    title: "Get voice state",
    description: "Read the voice state of a user (or of the bot when user_id is omitted) in a guild.",
    access: "read",
    input: { guild_id: guildIdField, user_id: snowflake.optional() },
    handler: async ({ guild_id, user_id }) =>
      client.rest.get(Routes.guildVoiceState(resolve.guild(guild_id).id, user_id ?? "@me")),
  });
