import {
  ChannelFlags,
  type ForumChannel,
  ForumLayoutType,
  type Guild,
  PermissionFlagsBits,
  SortOrderType,
} from "discord.js";
import { z } from "zod";
import { ToolError } from "../../tooling.js";
import { resolveEmoji } from "../emojis/resolve-emoji.js";

/** Everything Discord's "Get Started" checklist asks for when a forum is created. */
export const forumSettings = z.object({
  guidelines: z
    .string()
    .max(4096)
    .optional()
    .describe("Post guidelines shown at the top of the forum (stored as the channel topic, up to 4096 characters)."),
  tags: z
    .array(
      z.object({
        name: z.string().min(1).max(20),
        emoji: z.string().optional().describe("Unicode emoji, custom emoji id, or name of a custom emoji."),
        moderated: z.boolean().optional().describe("Only moderators can apply this tag."),
      }),
    )
    .max(20)
    .optional(),
  require_tag: z.boolean().optional().describe("Posts must have at least one tag."),
  default_reaction: z
    .string()
    .optional()
    .describe("Emoji members use to react to posts (unicode, custom emoji id, or name of a custom emoji)."),
  sort_order: z.enum(["latest_activity", "creation_date"]).optional(),
  layout: z.enum(["list", "gallery"]).optional(),
  post_slowmode_seconds: z.number().int().min(0).max(21600).optional().describe("Slowmode copied to each new post."),
  first_post: z
    .object({
      title: z.string().min(1).max(100),
      content: z.string().min(1).max(2000),
      tag_names: z.array(z.string()).max(5).optional().describe("Names of tags (defined in tags) to apply."),
    })
    .optional()
    .describe("Start the conversation with a first post."),
});
export type ForumSettings = z.infer<typeof forumSettings>;

export interface ForumChecklist {
  readonly done: string[];
  readonly missing: string[];
}

/** Mirrors the five items of Discord's forum "Get Started" panel. */
export function forumChecklist(guild: Guild, channel: ForumChannel): ForumChecklist {
  const everyone = channel.permissionsFor(guild.roles.everyone);
  const items: [string, boolean][] = [
    [
      "recommended permissions (@everyone can view and post)",
      Boolean(everyone?.has(PermissionFlagsBits.ViewChannel) && everyone.has(PermissionFlagsBits.SendMessages)),
    ],
    ["post guidelines", Boolean(channel.topic)],
    ["tags", channel.availableTags.length > 0],
    ["default reaction", channel.defaultReactionEmoji !== null],
    ["first post", channel.threads.cache.size > 0],
  ];
  return {
    done: items.filter(([, ok]) => ok).map(([name]) => name),
    missing: items.filter(([, ok]) => !ok).map(([name]) => name),
  };
}

/** Applies forum settings to an existing forum channel and, last, creates the first post. */
export async function applyForumSettings(
  guild: Guild,
  channel: ForumChannel,
  settings: ForumSettings,
  reason?: string,
): Promise<ForumChecklist> {
  const emojiFor = (value: string) => {
    const { emoji_id, emoji_name } = resolveEmoji(guild, value);
    return emoji_id ? { id: emoji_id, name: null } : { id: null, name: emoji_name ?? null };
  };

  const flags = settings.require_tag === undefined ? undefined : toggleFlag(channel, settings.require_tag);
  const edits = {
    topic: settings.guidelines,
    availableTags: settings.tags?.map((tag) => ({
      name: tag.name,
      moderated: tag.moderated ?? false,
      emoji: tag.emoji ? emojiFor(tag.emoji) : null,
    })),
    defaultReactionEmoji: settings.default_reaction ? emojiFor(settings.default_reaction) : undefined,
    defaultSortOrder:
      settings.sort_order === undefined
        ? undefined
        : settings.sort_order === "latest_activity"
          ? SortOrderType.LatestActivity
          : SortOrderType.CreationDate,
    defaultForumLayout:
      settings.layout === undefined
        ? undefined
        : settings.layout === "list"
          ? ForumLayoutType.ListView
          : ForumLayoutType.GalleryView,
    defaultThreadRateLimitPerUser: settings.post_slowmode_seconds,
    flags,
    reason,
  };
  const hasEdits = Object.values(edits).some((value) => value !== undefined && value !== reason);
  const edited = hasEdits ? ((await channel.edit(edits as never)) as ForumChannel) : channel;

  if (settings.first_post) {
    const wanted = settings.first_post.tag_names ?? [];
    const appliedTags = wanted.map((name) => {
      const tag = edited.availableTags.find((candidate) => candidate.name.toLowerCase() === name.toLowerCase());
      if (!tag) throw new ToolError(`first_post uses the tag "${name}", which is not defined in tags.`);
      return tag.id;
    });
    await edited.threads.create({
      name: settings.first_post.title,
      message: { content: settings.first_post.content },
      appliedTags,
      reason,
    });
  }
  return forumChecklist(guild, edited);
}

function toggleFlag(channel: ForumChannel, requireTag: boolean): number {
  const current = channel.flags.bitfield;
  return requireTag ? current | ChannelFlags.RequireTag : current & ~ChannelFlags.RequireTag;
}
