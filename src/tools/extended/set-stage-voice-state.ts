import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const setStageVoiceStateTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "set_stage_voice_state",
    title: "Set stage speaker state",
    description:
      "In a stage channel: let a user speak (suppress false) or move them back to the audience (suppress true). The user must already be connected to the stage. Omit user_id to change the bot itself.",
    access: "write",
    input: {
      guild_id: guildIdField,
      channel_id: snowflake.describe("The stage channel."),
      user_id: snowflake.optional(),
      suppress: z.boolean(),
    },
    handler: async ({ guild_id, channel_id, user_id, suppress }) => {
      await client.rest.patch(Routes.guildVoiceState(resolve.guild(guild_id).id, user_id ?? "@me"), {
        body: { channel_id, suppress },
      });
      return suppress ? "Moved to the audience." : "Allowed to speak.";
    },
  });
