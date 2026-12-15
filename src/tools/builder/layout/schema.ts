import { z } from "zod";
import { hexColor, permissionName } from "../../../schemas.js";
import { channelKind } from "../../channels/channel-kinds.js";
import { forumSettings } from "../../channels/forum.js";

/** A server described as data: roles and categories with channels. Used by export_server and import_server. */

const overwriteSpec = z.object({
  role: z.string().describe('Role name or "@everyone".'),
  allow: z.array(permissionName).optional(),
  deny: z.array(permissionName).optional(),
});

const channelSpec = z.object({
  name: z.string().min(1).max(100),
  kind: channelKind.default("text"),
  topic: z.string().max(1024).optional(),
  nsfw: z.boolean().optional(),
  slowmode_seconds: z.number().int().min(0).max(21600).optional(),
  bitrate: z.number().int().min(8000).optional(),
  user_limit: z.number().int().min(0).max(99).optional(),
  permissions: z.array(overwriteSpec).optional(),
  forum: forumSettings.optional(),
});

const categorySpec = z.object({
  name: z.string().min(1).max(100).optional().describe("Category name; leave out for channels without a category."),
  permissions: z.array(overwriteSpec).optional(),
  channels: z.array(channelSpec).max(50),
});

const roleSpec = z.object({
  name: z.string().min(1).max(100),
  color: hexColor.optional(),
  hoist: z.boolean().optional(),
  mentionable: z.boolean().optional(),
  permissions: z.array(permissionName).optional(),
});

export const layoutSchema = z.object({
  roles: z.array(roleSpec).max(250).optional(),
  categories: z.array(categorySpec).max(50),
});

export type Layout = z.infer<typeof layoutSchema>;
export type ChannelSpec = z.infer<typeof channelSpec>;
export type RoleSpec = z.infer<typeof roleSpec>;
export type CategorySpec = Layout["categories"][number];

export interface ApplyOptions {
  readonly dryRun: boolean;
  /** Replace Community-only channel kinds by the closest ordinary kind instead of failing. */
  readonly downgradeKinds: boolean;
  readonly rollback: boolean;
  readonly reason: string | undefined;
}

export interface ApplyResult {
  readonly dry_run: boolean;
  readonly roles_to_create: string[];
  readonly roles_reused: string[];
  readonly categories: number;
  readonly channels: number;
  readonly downgraded: string[];
}
