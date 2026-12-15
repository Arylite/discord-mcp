import {
  ChannelType,
  type ForumChannel,
  type Guild,
  type GuildBasedChannel,
  OverwriteType,
  PermissionsBitField,
} from "discord.js";
import { parseHexColor } from "../../../schemas.js";
import { ToolError } from "../../../tooling.js";
import { CHANNEL_KINDS } from "../../channels/channel-kinds.js";
import { applyForumSettings } from "../../channels/forum.js";
import { arrangeRolesBelow, botHighestRole } from "../../roles/arrange-roles-below.js";
import type { Plan } from "./plan.js";
import { roleKey } from "./role-key.js";
import type { ChannelSpec, RoleSpec } from "./schema.js";

/** What has been created so far, so a failure can be undone. */
export interface Created {
  readonly roles: string[];
  readonly channels: string[];
}

/** Creates the new roles, places them below the bot's role, and returns every role id by lowercase name. */
export async function createRoles(
  guild: Guild,
  specs: readonly RoleSpec[],
  existing: ReadonlyMap<string, string>,
  created: Created,
  reason: string | undefined,
): Promise<Map<string, string>> {
  const roleIds = new Map(existing);
  roleIds.set("@everyone", guild.id);
  for (const spec of specs) {
    const role = await guild.roles.create({
      name: spec.name,
      colors: spec.color === undefined ? undefined : { primaryColor: parseHexColor(spec.color) },
      hoist: spec.hoist,
      mentionable: spec.mentionable,
      permissions: spec.permissions as never,
      reason,
    });
    created.roles.push(role.id);
    roleIds.set(roleKey(spec.name), role.id);
  }
  const botRole = created.roles.length > 0 ? await botHighestRole(guild) : undefined;
  if (botRole) await arrangeRolesBelow(guild, created.roles, botRole.id);
  return roleIds;
}

/** Creates the categories and their channels in order. */
export async function createChannels(
  guild: Guild,
  categories: Plan["categories"],
  roleIds: ReadonlyMap<string, string>,
  created: Created,
  reason: string | undefined,
): Promise<void> {
  const overwrites = (specs: ChannelSpec["permissions"]) =>
    (specs ?? []).map((spec) => ({
      id: roleId(roleIds, spec.role),
      type: OverwriteType.Role,
      allow: new PermissionsBitField((spec.allow ?? []) as never),
      deny: new PermissionsBitField((spec.deny ?? []) as never),
    }));

  for (const category of categories) {
    let parent: GuildBasedChannel | undefined;
    if (category.name) {
      parent = await guild.channels.create({
        name: category.name,
        type: ChannelType.GuildCategory,
        permissionOverwrites: overwrites(category.permissions),
        reason,
      });
      created.channels.push(parent.id);
    }
    for (const spec of category.channels) {
      const channel = await guild.channels.create({
        name: spec.name,
        type: CHANNEL_KINDS[spec.kind],
        topic: spec.topic,
        nsfw: spec.nsfw,
        rateLimitPerUser: spec.slowmode_seconds,
        bitrate: spec.bitrate,
        userLimit: spec.user_limit,
        parent: parent?.id,
        permissionOverwrites: overwrites(spec.permissions),
        reason,
      });
      created.channels.push(channel.id);
      if (channel.type === ChannelType.GuildForum) {
        await applyForumSettings(guild, channel as ForumChannel, spec.forum ?? {}, reason);
      }
    }
  }
}

function roleId(roleIds: ReadonlyMap<string, string>, name: string): string {
  const id = roleIds.get(roleKey(name));
  if (!id) throw new ToolError(`Role "${name}" is not available. Nothing further was created.`);
  return id;
}
