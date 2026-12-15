import type { ForumChannel, MediaChannel } from "discord.js";
import { z } from "zod";
import { ToolError } from "../../tooling.js";

export const autoArchiveMinutes = z
  .union([z.literal(60), z.literal(1440), z.literal(4320), z.literal(10080)])
  .optional()
  .describe("Inactivity before the thread auto-archives: 60, 1440, 4320 or 10080 minutes.");

/** Tag names or ids of a forum, as the ids Discord wants; an unknown tag lists the ones that exist. */
export function resolveForumTags(forum: ForumLikeChannel, refs: readonly string[]): string[] {
  return refs.map((ref) => {
    const wanted = ref.toLowerCase();
    const tag = forum.availableTags.find(
      (candidate) => candidate.id === ref || candidate.name.toLowerCase() === wanted,
    );
    if (!tag) {
      const known = forum.availableTags.map((candidate) => candidate.name).join(", ") || "none";
      throw new ToolError(`Tag "${ref}" does not exist in ${forum.name}. Available tags: ${known}.`);
    }
    return tag.id;
  });
}

export type ForumLikeChannel = ForumChannel | MediaChannel;
