import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const getMemberVerificationFormTool = ({ client, resolve }: ToolContext) =>
  defineTool({
    name: "get_member_verification_form",
    title: "Get membership screening",
    description: "Read the membership screening (rules gate) form of a community guild.",
    access: "read",
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => client.rest.get(Routes.guildMemberVerification(resolve.guild(guild_id).id)),
  });
