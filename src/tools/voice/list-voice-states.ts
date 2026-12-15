import type { ToolContext } from "../../context.js";
import { guildIdField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const listVoiceStatesTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "list_voice_states",
    title: "List voice states",
    description: "List who is currently connected to voice channels, with mute/deafen/streaming state.",
    access: "read",
    input: { guild_id: guildIdField, channel_id: snowflake.optional() },
    handler: async ({ guild_id, channel_id }) =>
      resolve
        .guild(guild_id)
        .voiceStates.cache.filter((state) => !channel_id || state.channelId === channel_id)
        .map((state) => ({
          user_id: state.id,
          channel_id: state.channelId,
          server_muted: state.serverMute,
          server_deafened: state.serverDeaf,
          self_muted: state.selfMute,
          self_deafened: state.selfDeaf,
          streaming: state.streaming,
        })),
  });
