import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolFactory } from "../context.js";
import { guildIdField, snowflake } from "../schemas.js";
import { defineTool, ImageResult } from "../tooling.js";

/** Single-resource reads: cheaper than listing everything when you already know the id. */
export const lookupTools: ToolFactory = ({ client, resolve }) => {
  const applicationId = client.application.id;

  return [
    defineTool({
      name: "get_role",
      title: "Get role",
      description: "Get one role by id.",
      access: "read",
      input: { guild_id: guildIdField, role_id: snowflake },
      handler: async ({ guild_id, role_id }) => client.rest.get(Routes.guildRole(resolve.guild(guild_id).id, role_id)),
    }),

    defineTool({
      name: "get_emoji",
      title: "Get emoji",
      description: "Get one custom emoji of a guild by id.",
      access: "read",
      input: { guild_id: guildIdField, emoji_id: snowflake },
      handler: async ({ guild_id, emoji_id }) =>
        client.rest.get(Routes.guildEmoji(resolve.guild(guild_id).id, emoji_id)),
    }),

    defineTool({
      name: "get_guild_sticker",
      title: "Get guild sticker",
      description: "Get one custom sticker of a guild by id.",
      access: "read",
      input: { guild_id: guildIdField, sticker_id: snowflake },
      handler: async ({ guild_id, sticker_id }) =>
        client.rest.get(Routes.guildSticker(resolve.guild(guild_id).id, sticker_id)),
    }),

    defineTool({
      name: "get_automod_rule",
      title: "Get AutoMod rule",
      description: "Get one AutoMod rule by id.",
      access: "read",
      untrusted: true,
      input: { guild_id: guildIdField, rule_id: snowflake },
      handler: async ({ guild_id, rule_id }) =>
        client.rest.get(Routes.guildAutoModerationRule(resolve.guild(guild_id).id, rule_id)),
    }),

    defineTool({
      name: "get_scheduled_event",
      title: "Get scheduled event",
      description: "Get one scheduled event by id, with the number of interested users.",
      access: "read",
      untrusted: true,
      input: { guild_id: guildIdField, event_id: snowflake },
      handler: async ({ guild_id, event_id }) =>
        client.rest.get(Routes.guildScheduledEvent(resolve.guild(guild_id).id, event_id), {
          query: new URLSearchParams({ with_user_count: "true" }),
        }),
    }),

    defineTool({
      name: "get_stage_instance",
      title: "Get stage",
      description: "Get the running stage of a stage channel.",
      access: "read",
      input: { channel_id: snowflake },
      handler: async ({ channel_id }) => client.rest.get(Routes.stageInstance(channel_id)),
    }),

    defineTool({
      name: "get_thread_member",
      title: "Get thread member",
      description: "Check whether a user is in a thread, and when they joined.",
      access: "read",
      input: { thread_id: snowflake, user_id: snowflake },
      handler: async ({ thread_id, user_id }) => client.rest.get(Routes.threadMembers(thread_id, user_id)),
    }),

    defineTool({
      name: "get_webhook",
      title: "Get webhook",
      description: "Get one webhook by id (the token is never returned).",
      access: "read",
      input: { webhook_id: snowflake },
      handler: async ({ webhook_id }) => {
        const webhook = await client.fetchWebhook(webhook_id);
        return { id: webhook.id, name: webhook.name, channel_id: webhook.channelId, guild_id: webhook.guildId };
      },
    }),

    defineTool({
      name: "get_webhook_message",
      title: "Get webhook message",
      description: "Read a message posted through a webhook the bot owns.",
      access: "read",
      untrusted: true,
      input: { webhook_id: snowflake, message_id: snowflake, thread_id: snowflake.optional() },
      handler: async ({ webhook_id, message_id, thread_id }) => {
        const webhook = await client.fetchWebhook(webhook_id);
        const message = await webhook.fetchMessage(message_id, { threadId: thread_id });
        return { id: message.id, channel_id: message.channelId, content: message.content };
      },
    }),

    defineTool({
      name: "get_application_command",
      title: "Get slash command",
      description: "Get one registered command by id (global, or in a guild when guild_id is given).",
      access: "read",
      input: { command_id: snowflake, guild_id: snowflake.optional().describe("Omit for a global command.") },
      handler: async ({ command_id, guild_id }) =>
        client.rest.get(
          guild_id
            ? Routes.applicationGuildCommand(applicationId, guild_id, command_id)
            : Routes.applicationCommand(applicationId, command_id),
        ),
    }),

    defineTool({
      name: "get_application_emoji",
      title: "Get application emoji",
      description: "Get one application-owned emoji by id.",
      access: "read",
      input: { emoji_id: snowflake },
      handler: async ({ emoji_id }) => client.rest.get(Routes.applicationEmoji(applicationId, emoji_id)),
    }),

    defineTool({
      name: "get_entitlement",
      title: "Get entitlement",
      description: "Get one entitlement by id.",
      access: "read",
      input: { entitlement_id: snowflake },
      handler: async ({ entitlement_id }) => client.rest.get(Routes.entitlement(applicationId, entitlement_id)),
    }),

    defineTool({
      name: "get_soundboard_sound",
      title: "Get soundboard sound",
      description: "Get one custom soundboard sound of a guild by id.",
      access: "read",
      input: { guild_id: guildIdField, sound_id: snowflake },
      handler: async ({ guild_id, sound_id }) =>
        client.rest.get(Routes.guildSoundboardSound(resolve.guild(guild_id).id, sound_id)),
    }),

    defineTool({
      name: "get_guild_widget_image",
      title: "Get guild widget image",
      description: "Render the guild's widget banner as a PNG image (the widget must be enabled).",
      access: "read",
      input: {
        guild_id: guildIdField,
        style: z.enum(["shield", "banner1", "banner2", "banner3", "banner4"]).default("shield"),
      },
      handler: async ({ guild_id, style }) => {
        const bytes = await client.rest.get(Routes.guildWidgetImage(resolve.guild(guild_id).id), {
          query: new URLSearchParams({ style }),
        });
        return new ImageResult(bytes as Uint8Array, "image/png");
      },
    }),
  ];
};
