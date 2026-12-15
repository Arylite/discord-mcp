import type { APIEmbed, PermissionsString } from "discord.js";
import { PermissionFlagsBits } from "discord.js";
import { z } from "zod";

// A refinement rather than a regex: the pattern would be repeated in the schema of every tool.
export const snowflake = z.string().refine((value) => /^\d{17,20}$/.test(value), "must be a Discord id (17-20 digits)");

export const guildIdField = snowflake
  .optional()
  .describe("Guild (server) id. Optional if the bot is in a single guild or DISCORD_GUILD_ID is set.");

/** A channel id, or the exact name of a channel when it is unambiguous. */
export const channelRef = z.string().min(1).max(100).describe("Channel id, or exact channel name when unambiguous.");

/** A role id, or the exact name of a role when it is unambiguous. */
export const roleRef = z
  .string()
  .min(1)
  .max(100)
  .describe('Role id, or exact role name when unambiguous ("@everyone" works).');

export const verboseField = z
  .boolean()
  .default(false)
  .describe("Return every field instead of the short summary (id, name, color, position).");

export const reasonField = z.string().max(512).optional().describe("Reason recorded in the guild audit log.");

const permissionNames = Object.keys(PermissionFlagsBits) as [PermissionsString, ...PermissionsString[]];
export const permissionName = z.enum(permissionNames);

export const hexColor = z.string().regex(/^#?[0-9a-fA-F]{6}$/, "must be a hex color such as #5865F2");

export function parseHexColor(value: string): number {
  return Number.parseInt(value.replace("#", ""), 16);
}

export const embedSchema = z.object({
  title: z.string().max(256).optional(),
  description: z.string().max(4096).optional(),
  url: z.url().optional(),
  color: hexColor.optional(),
  author_name: z.string().max(256).optional(),
  footer: z.string().max(2048).optional(),
  image_url: z.url().optional(),
  thumbnail_url: z.url().optional(),
  fields: z
    .array(
      z.object({
        name: z.string().min(1).max(256),
        value: z.string().min(1).max(1024),
        inline: z.boolean().optional(),
      }),
    )
    .max(25)
    .optional(),
});

export type EmbedInput = z.infer<typeof embedSchema>;

export function toApiEmbed(embed: EmbedInput): APIEmbed {
  return {
    title: embed.title,
    description: embed.description,
    url: embed.url,
    color: embed.color === undefined ? undefined : parseHexColor(embed.color),
    author: embed.author_name === undefined ? undefined : { name: embed.author_name },
    footer: embed.footer === undefined ? undefined : { text: embed.footer },
    image: embed.image_url === undefined ? undefined : { url: embed.image_url },
    thumbnail: embed.thumbnail_url === undefined ? undefined : { url: embed.thumbnail_url },
    fields: embed.fields,
  };
}

/** A free-form JSON object (Discord payloads the server passes through untouched). */
export const freeObject = z.looseObject({});
