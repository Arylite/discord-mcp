import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const editMemberTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "edit_member",
    title: "Edit member",
    description:
      "Change several attributes of a member in one call: nickname, roles (replaces all), server mute/deafen, voice channel (null disconnects), timeout end (null removes) and member flags. Each attribute needs its own permission.",
    access: "write",
    input: {
      guild_id: guildIdField,
      user_id: snowflake,
      nickname: z.string().max(32).nullable().optional(),
      role_ids: z.array(snowflake).max(250).optional(),
      mute: z.boolean().optional(),
      deafen: z.boolean().optional(),
      voice_channel_id: snowflake.nullable().optional(),
      timeout_until: z.iso.datetime({ offset: true }).nullable().optional().describe("Up to 28 days ahead."),
      flags: z.number().int().optional().describe("Member flags bitfield; only BYPASSES_VERIFICATION (4) is editable."),
      reason: reasonField,
    },
    handler: async ({ guild_id, user_id, reason, ...fields }) =>
      client.rest.patch(Routes.guildMember(resolve.guild(guild_id).id, user_id), {
        body: {
          nick: fields.nickname,
          roles: fields.role_ids,
          mute: fields.mute,
          deaf: fields.deafen,
          channel_id: fields.voice_channel_id,
          communication_disabled_until: fields.timeout_until,
          flags: fields.flags,
        },
        reason,
      }),
  });
