import { type Guild, type GuildBasedChannel, GuildFeature, OverwriteType, type PermissionsString } from "discord.js";
import { z } from "zod";
import { findRoleByName } from "../../resolvers.js";
import { permissionName, snowflake } from "../../schemas.js";
import { ToolError } from "../../tooling.js";
import { type ChannelKind, COMMUNITY_ONLY_KINDS } from "./channel-kinds.js";
import { forumSettings } from "./forum.js";

export const overwriteInput = z.object({
  role: z.string().optional().describe('Role id, role name or "@everyone".'),
  member_id: snowflake.optional().describe("Member id (use instead of role)."),
  allow: z.array(permissionName).optional(),
  deny: z.array(permissionName).optional(),
});

export type OverwriteInput = z.infer<typeof overwriteInput>;

export interface ResolvedOverwrite {
  readonly id: string;
  readonly type: OverwriteType;
  readonly allow: PermissionsString[];
  readonly deny: PermissionsString[];
}

/** Turns role names and ids into permission overwrites, failing before anything is created. */
export function resolveOverwrites(guild: Guild, inputs: readonly OverwriteInput[] | undefined): ResolvedOverwrite[] {
  return (inputs ?? []).map((input) => {
    const allow = input.allow ?? [];
    const deny = input.deny ?? [];
    const both = allow.filter((name) => deny.includes(name));
    if (both.length > 0) throw new ToolError(`${both.join(", ")} cannot be both allowed and denied.`);
    if (input.member_id) return { id: input.member_id, type: OverwriteType.Member, allow, deny };
    if (!input.role) throw new ToolError("Each permission overwrite needs a role or a member_id.");
    const role = /^\d{17,20}$/.test(input.role) ? guild.roles.cache.get(input.role) : findRoleByName(guild, input.role);
    if (!role) throw new ToolError(`Role "${input.role}" not found. Create it first or use list_roles.`);
    return { id: role.id, type: OverwriteType.Role, allow, deny };
  });
}

export function assertCommunityIfNeeded(guild: Guild, kinds: Iterable<ChannelKind>): void {
  const needed = [...new Set(kinds)].filter((kind) => kind in COMMUNITY_ONLY_KINDS);
  if (needed.length > 0 && !guild.features.includes(GuildFeature.Community)) {
    throw new ToolError(
      `Channel kinds ${needed.join(", ")} require the Community feature, which this guild does not have. ` +
        "Enable community mode first (enable_community_mode), or use text and voice channels. Nothing was created.",
    );
  }
}

export function describeSetup(setup: { done: string[]; missing: string[] }) {
  return setup.missing.length === 0
    ? { complete: true, done: setup.done }
    : {
        complete: false,
        done: setup.done,
        missing: setup.missing,
        next: "Finish the missing items with edit_channel (forum).",
      };
}

export const channelDetails = {
  topic: z.string().max(1024).optional(),
  nsfw: z.boolean().optional(),
  slowmode_seconds: z.number().int().min(0).max(21600).optional(),
  bitrate: z.number().int().min(8000).optional().describe("Voice channels only, in bits per second."),
  user_limit: z.number().int().min(0).max(99).optional().describe("Voice channels only (0 = unlimited)."),
  permissions: z.array(overwriteInput).max(100).optional().describe("Permission overwrites applied at creation."),
  forum: forumSettings
    .optional()
    .describe("Forum channels only: guidelines, tags, default reaction, layout, first post."),
};

export type PermissionOverwritable = Extract<GuildBasedChannel, { permissionOverwrites: unknown }>;

export function assertPermissionOverwritable(channel: GuildBasedChannel): asserts channel is PermissionOverwritable {
  if (!("permissionOverwrites" in channel)) {
    throw new ToolError(`Channel ${channel.id} does not support permission overwrites.`);
  }
}
