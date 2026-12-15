import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { channelRef, reasonField } from "../../schemas.js";
import { serializeInvite } from "../../serializers.js";
import { defineTool, ToolError } from "../../tooling.js";

export const createInviteTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "create_invite",
    title: "Create invite",
    description: "Create an invite link for a channel.",
    access: "write",
    input: {
      channel_id: channelRef,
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
  });
