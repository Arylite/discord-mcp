import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { defineTool } from "../../tooling.js";
import { ACTIVITIES } from "./shared.js";

export const setBotPresenceTool = ({ client }: ToolContext) =>
  defineTool({
    name: "set_bot_presence",
    title: "Set bot presence",
    description: "Change the bot's online status and the activity shown under its name.",
    access: "write",
    input: {
      status: z.enum(["online", "idle", "dnd", "invisible"]).default("online"),
      activity_type: z.enum(["playing", "listening", "watching", "competing"]).optional(),
      activity_name: z.string().min(1).max(128).optional(),
    },
    handler: async ({ status, activity_type, activity_name }) => {
      client.user.setPresence({
        status,
        activities:
          activity_name === undefined ? [] : [{ name: activity_name, type: ACTIVITIES[activity_type ?? "playing"] }],
      });
      return `Presence set to ${status}${activity_name ? ` (${activity_type ?? "playing"} ${activity_name})` : ""}.`;
    },
  });
