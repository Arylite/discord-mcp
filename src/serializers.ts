import {
  ChannelType,
  type Guild,
  type GuildBan,
  type GuildBasedChannel,
  type GuildMember,
  type GuildScheduledEvent,
  GuildScheduledEventEntityType,
  GuildScheduledEventStatus,
  type Invite,
  type Message,
  MessageType,
  type Role,
} from "discord.js";

/** Plain, snake_case views of Discord objects: compact and stable for the model. */

export function serializeGuild(guild: Guild) {
  return {
    id: guild.id,
    name: guild.name,
    description: guild.description,
    owner_id: guild.ownerId,
    member_count: guild.memberCount,
    created_at: guild.createdAt.toISOString(),
  };
}

export function serializeChannel(channel: GuildBasedChannel) {
  return {
    id: channel.id,
    name: channel.name,
    type: ChannelType[channel.type],
    parent_id: channel.parentId,
    position: "position" in channel ? channel.position : null,
    topic: "topic" in channel ? channel.topic : null,
    nsfw: "nsfw" in channel ? channel.nsfw : null,
  };
}

export function serializeMember(member: GuildMember) {
  return {
    id: member.id,
    username: member.user.username,
    display_name: member.displayName,
    nickname: member.nickname,
    bot: member.user.bot,
    role_ids: member.roles.cache.filter((role) => role.id !== member.guild.id).map((role) => role.id),
    joined_at: member.joinedAt?.toISOString() ?? null,
    account_created_at: member.user.createdAt.toISOString(),
    pending: member.pending,
    timed_out_until: member.communicationDisabledUntil?.toISOString() ?? null,
  };
}

/** The few fields a caller needs after changing a role. */
export function serializeRoleBrief(role: Role) {
  return { id: role.id, name: role.name, color: role.hexColor, position: role.position };
}

export function serializeRole(role: Role) {
  return {
    id: role.id,
    name: role.name,
    color: role.hexColor,
    position: role.position,
    hoist: role.hoist,
    mentionable: role.mentionable,
    managed: role.managed,
    permissions: role.permissions.toArray(),
  };
}

export function serializeMessage(message: Message) {
  return {
    id: message.id,
    channel_id: message.channelId,
    author: {
      id: message.author.id,
      username: message.author.username,
      bot: message.author.bot,
    },
    type: MessageType[message.type],
    system: message.system,
    content: message.content,
    created_at: message.createdAt.toISOString(),
    edited_at: message.editedAt?.toISOString() ?? null,
    pinned: message.pinned,
    reply_to_message_id: message.reference?.messageId ?? null,
    attachments: message.attachments.map((attachment) => ({
      name: attachment.name,
      url: attachment.url,
      content_type: attachment.contentType,
    })),
    embeds: message.embeds.map((embed) => embed.toJSON()),
    reactions: message.reactions.cache.map((reaction) => ({
      emoji: reaction.emoji.toString(),
      count: reaction.count,
    })),
    url: message.url,
  };
}

export function serializeInvite(invite: Invite) {
  return {
    code: invite.code,
    url: invite.url,
    channel_id: invite.channelId,
    inviter_id: invite.inviterId,
    uses: invite.uses,
    max_uses: invite.maxUses,
    expires_at: invite.expiresAt?.toISOString() ?? null,
    temporary: invite.temporary,
  };
}

export function serializeBan(ban: GuildBan) {
  return {
    user_id: ban.user.id,
    username: ban.user.username,
    reason: ban.reason,
  };
}

export function serializeEvent(event: GuildScheduledEvent) {
  return {
    id: event.id,
    name: event.name,
    description: event.description,
    status: GuildScheduledEventStatus[event.status],
    entity_type: GuildScheduledEventEntityType[event.entityType],
    channel_id: event.channelId,
    location: event.entityMetadata?.location ?? null,
    starts_at: event.scheduledStartAt?.toISOString() ?? null,
    ends_at: event.scheduledEndAt?.toISOString() ?? null,
    interested_users: event.userCount,
    url: event.url,
  };
}
