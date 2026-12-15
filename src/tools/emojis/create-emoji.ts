import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { urlToDataUri } from "../../media.js";
import { guildIdField, reasonField, snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { serializeEmoji } from "./shared.js";

export const createEmojiTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "create_emoji",
    title: "Create emoji",
    description: "Create a custom emoji from an image URL (PNG, JPG or GIF, max 256 KB).",
    access: "write",
    input: {
      guild_id: guildIdField,
      name: z.string().min(2).max(32).regex(/^\w+$/, "letters, digits and underscores only"),
      image_url: z.url(),
      role_ids: z.array(snowflake).optional().describe("Restrict usage to these roles."),
      reason: reasonField,
    },
    handler: async ({ guild_id, name, image_url, role_ids, reason }) =>
      serializeEmoji(
        await resolve
          .guild(guild_id)
          .emojis.create({ attachment: await urlToDataUri(image_url), name, roles: role_ids, reason }),
      ),
  });
