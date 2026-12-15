import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { urlToDataUri } from "../../media.js";
import { guildIdField, reasonField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const editBotGuildProfileTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "edit_bot_guild_profile",
    title: "Edit bot's server profile",
    description: "Change the bot's own nickname, bio, avatar or banner inside one guild (images by URL, null resets).",
    access: "write",
    input: {
      guild_id: guildIdField,
      nickname: z.string().max(32).nullable().optional(),
      bio: z.string().max(190).nullable().optional(),
      avatar_url: z.url().nullable().optional(),
      banner_url: z.url().nullable().optional(),
      reason: reasonField,
    },
    handler: async ({ guild_id, nickname, bio, avatar_url, banner_url, reason }) =>
      client.rest.patch(Routes.guildMember(resolve.guild(guild_id).id, "@me"), {
        body: {
          nick: nickname,
          bio,
          avatar: avatar_url ? await urlToDataUri(avatar_url) : avatar_url,
          banner: banner_url ? await urlToDataUri(banner_url) : banner_url,
        },
        reason,
      }),
  });
