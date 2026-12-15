import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField, reasonField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const setGuildMfaLevelTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "set_guild_mfa_level",
    title: "Set guild MFA requirement",
    description:
      "Require (or stop requiring) 2FA for moderators. Only works when the bot's owner is the guild owner. Only the guild owner can do this, so it fails for a bot that does not own the guild.",
    access: "write",
    input: { guild_id: guildIdField, require_mfa: z.boolean(), reason: reasonField },
    handler: async ({ guild_id, require_mfa, reason }) =>
      client.rest.post(Routes.guildMFA(resolve.guild(guild_id).id), { body: { level: require_mfa ? 1 : 0 }, reason }),
  });
