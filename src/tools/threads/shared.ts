import { z } from "zod";

export const autoArchiveMinutes = z
  .union([z.literal(60), z.literal(1440), z.literal(4320), z.literal(10080)])
  .optional()
  .describe("Inactivity before the thread auto-archives: 60, 1440, 4320 or 10080 minutes.");
