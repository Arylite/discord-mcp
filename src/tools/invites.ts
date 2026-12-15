import { z } from "zod";
import type { ToolFactory } from "../context.js";
import { guildIdField, reasonField, snowflake } from "../schemas.js";
import { serializeInvite } from "../serializers.js";
import { defineTool, ToolError } from "../tooling.js";

export const inviteTools: ToolFactory = ({ resolve }) => [
  defineTool({
    name: "list_invites",
    title: "List invites",
    description: "List the active invites of a guild.",
    access: "read",
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => {
      const invites = await resolve.guild(guild_id).invites.fetch();
      return invites.map(serializeInvite);
    },
  }),

  defineTool({
    name: "create_invite",
    title: "Create invite",
    description: "Create an invite link for a channel.",
    access: "write",
    input: {
      channel_id: snowflake,
      max_age_seconds: z.number().int().min(0).max(604800).default(86400).describe("0 means never expires."),
      max_uses: z.number().int().min(0).max(100).default(0).describe("0 means unlimited."),
      temporary: z.boolean().default(false).describe("Members are removed when they disconnect unless given a role."),
      reason: reasonField,
    },
    handler: async ({ channel_id, max_age_seconds, max_uses, temporary, reason }) => {
      const channel = await resolve.channel(channel_id);
      if (!("createInvite" in channel)) {
        throw new ToolError(`Channel ${channel.name} does not support invites.`);
      }
      const invite = await channel.createInvite({
        maxAge: max_age_seconds,
        maxUses: max_uses,
        temporary,
        reason,
      });
      return serializeInvite(invite);
    },
  }),

  defineTool({
    name: "delete_invite",
    title: "Delete invite",
    description: "Revoke an invite by its code.",
    access: "destructive",
    input: { guild_id: guildIdField, code: z.string().min(1), reason: reasonField },
    handler: async ({ guild_id, code, reason }) => {
      await resolve.guild(guild_id).invites.delete(code, reason);
      return `Deleted invite ${code}.`;
    },
  }),
];
