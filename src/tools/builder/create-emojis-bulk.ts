import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { urlToDataUri } from "../../media.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const createEmojisBulkTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "create_emojis_bulk",
    title: "Create several emojis from image URLs",
    description:
      "Upload many custom emojis in one call from any public image URLs (PNG, JPG, GIF; Discord limits each file to 256 KB, and the server has an emoji slot limit). Each entry is independent: the reply lists which were created, skipped (name already exists) or failed and why, so you can retry only the failed ones.",
    access: "write",
    input: {
      guild_id: guildIdField,
      emojis: z
        .array(
          z.object({
            name: z.string().min(2).max(32).regex(/^\w+$/, "letters, digits and underscores only"),
            image_url: z.url(),
            role_ids: z.array(snowflake).optional().describe("Restrict usage to these roles."),
          }),
        )
        .min(1)
        .max(50),
      skip_existing: z
        .boolean()
        .default(true)
        .describe("Skip names that already exist instead of creating duplicates."),
      reason: reasonField,
    },
    handler: async ({ guild_id, emojis, skip_existing, reason }) => {
      const guild = resolve.guild(guild_id);
      const results: { name: string; status: string; id?: string; usage?: string; detail?: string }[] = [];
      for (const entry of emojis) {
        if (skip_existing && guild.emojis.cache.some((emoji) => emoji.name === entry.name)) {
          results.push({ name: entry.name, status: "skipped", detail: "an emoji with this name already exists" });
          continue;
        }
        try {
          const emoji = await guild.emojis.create({
            attachment: await urlToDataUri(entry.image_url),
            name: entry.name,
            roles: entry.role_ids,
            reason,
          });
          results.push({ name: entry.name, status: "created", id: emoji.id, usage: emoji.toString() });
        } catch (error) {
          results.push({
            name: entry.name,
            status: "failed",
            detail: error instanceof Error ? error.message : String(error),
          });
        }
      }
      const count = (status: string) => results.filter((result) => result.status === status).length;
      return { created: count("created"), skipped: count("skipped"), failed: count("failed"), results };
    },
  });
