import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const addGuildMemberTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "add_guild_member",
    title: "Add user to guild",
    description:
      "Add a user to the guild using an OAuth2 access token with the guilds.join scope that the user gave your application. The token is a secret: never log or repeat it.",
    access: "write",
    input: {
      guild_id: guildIdField,
      user_id: snowflake,
      access_token: z.string().min(1),
      nickname: z.string().max(32).optional(),
      role_ids: z.array(snowflake).optional(),
      mute: z.boolean().optional(),
      deafen: z.boolean().optional(),
    },
    handler: async ({ guild_id, user_id, access_token, nickname, role_ids, mute, deafen }) =>
      client.rest.put(Routes.guildMember(resolve.guild(guild_id).id, user_id), {
        body: { access_token, nick: nickname, roles: role_ids, mute, deaf: deafen },
      }),
  });
