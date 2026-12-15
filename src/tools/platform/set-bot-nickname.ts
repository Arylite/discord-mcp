import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const setBotNicknameTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "set_bot_nickname",
    title: "Set bot nickname",
    description: "Change the bot's own nickname in a guild (null resets it).",
    access: "write",
    input: { guild_id: guildIdField, nickname: z.string().max(32).nullable(), reason: reasonField },
    handler: async ({ guild_id, nickname, reason }) =>
      client.rest.patch(Routes.guildCurrentMemberNickname(resolve.guild(guild_id).id), {
        body: { nick: nickname },
        reason,
      }),
  });
