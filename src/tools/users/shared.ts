import { ActivityType } from "discord.js";

export const ACTIVITIES = {
  playing: ActivityType.Playing,
  listening: ActivityType.Listening,
  watching: ActivityType.Watching,
  competing: ActivityType.Competing,
} as const;
