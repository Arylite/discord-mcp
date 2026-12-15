import { z } from "zod";

export const roleStyle = {
  icon_url: z.url().optional().describe("Public image URL used as the role icon (needs a boosted server)."),
  unicode_emoji: z
    .string()
    .max(32)
    .optional()
    .describe("Unicode emoji used as the role icon (needs a boosted server)."),
};
