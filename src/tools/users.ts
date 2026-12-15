import { ActivityType } from "discord.js";
import { z } from "zod";
import type { ToolFactory } from "../context.js";
import { embedSchema, snowflake, toApiEmbed } from "../schemas.js";
import { defineTool, ToolError } from "../tooling.js";

const ACTIVITIES = {
  playing: ActivityType.Playing,
  listening: ActivityType.Listening,
  watching: ActivityType.Watching,
  competing: ActivityType.Competing,
} as const;

export const userTools: ToolFactory = ({ client, resolve }) => [
  defineTool({
    name: "get_bot_info",
    title: "Get bot info",
    description: "Return the bot's identity, number of guilds, gateway latency and uptime.",
    access: "read",
    input: {},
    handler: async () => ({
      id: client.user.id,
      username: client.user.username,
      guild_count: resolve.visibleGuilds().length,
      ping_ms: client.ws.ping,
      uptime_seconds: Math.round((client.uptime ?? 0) / 1000),
    }),
  }),

  defineTool({
    name: "get_user",
    title: "Get user",
    description: "Look up any Discord user by id.",
    access: "read",
    input: { user_id: snowflake },
    handler: async ({ user_id }) => {
      const user = await client.users.fetch(user_id, { force: true });
      return {
        id: user.id,
        username: user.username,
        display_name: user.displayName,
        bot: user.bot,
        created_at: user.createdAt.toISOString(),
        avatar_url: user.displayAvatarURL(),
        banner_url: user.bannerURL() ?? null,
        flags: user.flags?.toArray() ?? [],
      };
    },
  }),

  defineTool({
    name: "send_direct_message",
    title: "Send direct message",
    description:
      "Send a private message to a user. Fails if the user blocked the bot or disabled DMs from server members.",
    access: "write",
    input: {
      user_id: snowflake,
      content: z.string().max(2000).optional(),
      embeds: z.array(embedSchema).max(10).optional(),
    },
    handler: async ({ user_id, content, embeds }) => {
      if (!content && !embeds?.length) throw new ToolError("Provide content or embeds.");
      const user = await client.users.fetch(user_id);
      const message = await user.send({
        content,
        embeds: embeds?.map(toApiEmbed),
        allowedMentions: { parse: [] },
      });
      return { id: message.id, channel_id: message.channelId };
    },
  }),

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
  }),
];
