import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolFactory } from "../context.js";
import { urlToDataUri } from "../media.js";
import { freeObject, guildIdField, reasonField, snowflake } from "../schemas.js";
import { defineTool, ToolError } from "../tooling.js";

const MAX_TARGET_USERS = 1000;

/** Less common edits and operations that complete the REST API coverage. */
export const advancedTools: ToolFactory = ({ client, resolve }) => {
  const applicationId = client.application.id;

  return [
    defineTool({
      name: "edit_member",
      title: "Edit member",
      description:
        "Change several attributes of a member in one call: nickname, roles (replaces all), server mute/deafen, voice channel (null disconnects), timeout end (null removes) and member flags. Each attribute needs its own permission.",
      access: "write",
      input: {
        guild_id: guildIdField,
        user_id: snowflake,
        nickname: z.string().max(32).nullable().optional(),
        role_ids: z.array(snowflake).max(250).optional(),
        mute: z.boolean().optional(),
        deafen: z.boolean().optional(),
        voice_channel_id: snowflake.nullable().optional(),
        timeout_until: z.iso.datetime({ offset: true }).nullable().optional().describe("Up to 28 days ahead."),
        flags: z
          .number()
          .int()
          .optional()
          .describe("Member flags bitfield; only BYPASSES_VERIFICATION (4) is editable."),
        reason: reasonField,
      },
      handler: async ({ guild_id, user_id, reason, ...fields }) =>
        client.rest.patch(Routes.guildMember(resolve.guild(guild_id).id, user_id), {
          body: {
            nick: fields.nickname,
            roles: fields.role_ids,
            mute: fields.mute,
            deaf: fields.deafen,
            channel_id: fields.voice_channel_id,
            communication_disabled_until: fields.timeout_until,
            flags: fields.flags,
          },
          reason,
        }),
    }),

    defineTool({
      name: "add_guild_member",
      title: "Add user to guild",
      description:
        "Add a user to the guild using an OAuth2 access token with the guilds.join scope that the user gave your application. The token is a secret: never log or repeat it.",
      access: "write",
      input: {
        guild_id: guildIdField,
        user_id: snowflake,
        access_token: z.string().min(1),
        nickname: z.string().max(32).optional(),
        role_ids: z.array(snowflake).optional(),
        mute: z.boolean().optional(),
        deafen: z.boolean().optional(),
      },
      handler: async ({ guild_id, user_id, access_token, nickname, role_ids, mute, deafen }) =>
        client.rest.put(Routes.guildMember(resolve.guild(guild_id).id, user_id), {
          body: { access_token, nick: nickname, roles: role_ids, mute, deaf: deafen },
        }),
    }),

    defineTool({
      name: "edit_bot_guild_profile",
      title: "Edit bot's server profile",
      description:
        "Change the bot's own nickname, bio, avatar or banner inside one guild (images by URL, null resets).",
      access: "write",
      input: {
        guild_id: guildIdField,
        nickname: z.string().max(32).nullable().optional(),
        bio: z.string().max(190).nullable().optional(),
        avatar_url: z.url().nullable().optional(),
        banner_url: z.url().nullable().optional(),
        reason: reasonField,
      },
      handler: async ({ guild_id, nickname, bio, avatar_url, banner_url, reason }) =>
        client.rest.patch(Routes.guildMember(resolve.guild(guild_id).id, "@me"), {
          body: {
            nick: nickname,
            bio,
            avatar: avatar_url ? await urlToDataUri(avatar_url) : avatar_url,
            banner: banner_url ? await urlToDataUri(banner_url) : banner_url,
          },
          reason,
        }),
    }),

    defineTool({
      name: "edit_sticker",
      title: "Edit sticker",
      description: "Rename a custom sticker or change its description or tags.",
      access: "write",
      input: {
        guild_id: guildIdField,
        sticker_id: snowflake,
        name: z.string().min(2).max(30).optional(),
        description: z.string().max(100).nullable().optional(),
        tags: z.string().min(2).max(200).optional(),
        reason: reasonField,
      },
      handler: async ({ guild_id, sticker_id, reason, ...body }) =>
        client.rest.patch(Routes.guildSticker(resolve.guild(guild_id).id, sticker_id), { body, reason }),
    }),

    defineTool({
      name: "edit_template",
      title: "Edit guild template",
      description: "Change the name or description of a guild template.",
      access: "write",
      input: {
        guild_id: guildIdField,
        code: z.string().min(1),
        name: z.string().min(1).max(100).optional(),
        description: z.string().max(120).nullable().optional(),
      },
      handler: async ({ guild_id, code, ...body }) =>
        client.rest.patch(Routes.guildTemplate(resolve.guild(guild_id).id, code), { body }),
    }),

    defineTool({
      name: "create_guild_from_template",
      title: "Create guild from template",
      description:
        "Create a new guild owned by the bot from a template code (only while the bot is in fewer than 10 guilds).",
      access: "write",
      input: { code: z.string().min(1), name: z.string().min(2).max(100), icon_url: z.url().optional() },
      handler: async ({ code, name, icon_url }) =>
        client.rest.post(Routes.template(code), {
          body: { name, icon: icon_url ? await urlToDataUri(icon_url) : undefined },
        }),
    }),

    defineTool({
      name: "edit_stage_instance",
      title: "Edit stage",
      description: "Change the topic of a running stage.",
      access: "write",
      input: { channel_id: snowflake, topic: z.string().min(1).max(120), reason: reasonField },
      handler: async ({ channel_id, topic, reason }) =>
        client.rest.patch(Routes.stageInstance(channel_id), { body: { topic }, reason }),
    }),

    defineTool({
      name: "edit_application_emoji",
      title: "Rename application emoji",
      description: "Rename an application-owned emoji.",
      access: "write",
      input: { emoji_id: snowflake, name: z.string().min(2).max(32).regex(/^\w+$/) },
      handler: async ({ emoji_id, name }) =>
        client.rest.patch(Routes.applicationEmoji(applicationId, emoji_id), { body: { name } }),
    }),

    defineTool({
      name: "edit_member_verification_form",
      title: "Edit membership screening",
      description:
        "Edit the membership screening (rules gate) of a community guild. form_fields, when given, replaces all fields (Discord form field objects).",
      access: "write",
      input: {
        guild_id: guildIdField,
        enabled: z.boolean().optional(),
        description: z.string().max(300).nullable().optional(),
        form_fields: z.array(freeObject).max(5).optional(),
      },
      handler: async ({ guild_id, ...body }) =>
        client.rest.patch(Routes.guildMemberVerification(resolve.guild(guild_id).id), { body }),
    }),

    defineTool({
      name: "leave_thread",
      title: "Leave thread",
      description: "Make the bot leave a thread.",
      access: "write",
      input: { thread_id: snowflake },
      handler: async ({ thread_id }) => {
        await client.rest.delete(Routes.threadMembers(thread_id, "@me"));
        return `Left thread ${thread_id}.`;
      },
    }),

    defineTool({
      name: "execute_webhook_slack",
      title: "Post Slack-format payload to webhook",
      description:
        "Send a Slack incoming-webhook payload (text, attachments, blocks...) through a webhook the bot owns. Slack's channel, icon_emoji and mrkdwn fields are not supported by Discord.",
      access: "write",
      input: { webhook_id: snowflake, payload: freeObject, thread_id: snowflake.optional() },
      handler: async ({ webhook_id, payload, thread_id }) =>
        postPlatformWebhook(webhook_id, "slack", payload, thread_id),
    }),

    defineTool({
      name: "execute_webhook_github",
      title: "Post GitHub-format payload to webhook",
      description:
        "Send a GitHub webhook event payload through a webhook the bot owns, so Discord renders it like GitHub's own integration. Pass the event name as github_event.",
      access: "write",
      input: {
        webhook_id: snowflake,
        github_event: z.string().min(1).describe("Value of the X-GitHub-Event header, e.g. push or issues."),
        payload: freeObject,
        thread_id: snowflake.optional(),
      },
      handler: async ({ webhook_id, github_event, payload, thread_id }) =>
        postPlatformWebhook(webhook_id, "github", payload, thread_id, { "X-GitHub-Event": github_event }),
    }),

    defineTool({
      name: "set_invite_target_users",
      title: "Set invite target users",
      description:
        "Restrict an invite to a list of users (replaces the current list). Uploads a CSV with a user_id header. Needs to be the inviter or have Manage Server.",
      access: "write",
      input: { code: z.string().min(1), user_ids: z.array(snowflake).min(1).max(MAX_TARGET_USERS) },
      handler: async ({ code, user_ids }) => {
        const csv = `user_id\n${user_ids.join("\n")}\n`;
        await client.rest.put(Routes.inviteTargetUsers(code), {
          files: [
            { name: "target_users.csv", key: "target_users_file", contentType: "text/csv", data: Buffer.from(csv) },
          ],
        });
        return `Invite ${code} is now restricted to ${user_ids.length} users. Use get_invite_target_users_job_status to follow processing.`;
      },
    }),

    defineTool({
      name: "add_invite_target_users_bulk",
      title: "Add many invite target users",
      description: "Allow up to 1000 more users to use a targeted invite.",
      access: "write",
      input: { code: z.string().min(1), user_ids: z.array(snowflake).min(1).max(MAX_TARGET_USERS) },
      handler: async ({ code, user_ids }) => {
        await client.rest.post(Routes.inviteTargetUsersBulkAdd(code), { body: { user_ids } });
        return `Added ${user_ids.length} users to invite ${code}.`;
      },
    }),

    defineTool({
      name: "remove_invite_target_users_bulk",
      title: "Remove many invite target users",
      description: "Stop allowing up to 1000 users to use a targeted invite.",
      access: "write",
      input: { code: z.string().min(1), user_ids: z.array(snowflake).min(1).max(MAX_TARGET_USERS) },
      handler: async ({ code, user_ids }) => {
        await client.rest.post(Routes.inviteTargetUsersBulkDelete(code), { body: { user_ids } });
        return `Removed ${user_ids.length} users from invite ${code}.`;
      },
    }),

    defineTool({
      name: "get_invite_target_users_job_status",
      title: "Get invite target users job status",
      description:
        "Check the processing status of the last target-users upload of an invite (status 0 unspecified, 1 processing, 2 completed, 3 failed).",
      access: "read",
      input: { code: z.string().min(1) },
      handler: async ({ code }) => client.rest.get(Routes.inviteTargetUsersJobStatus(code)),
    }),
  ];

  async function postPlatformWebhook(
    webhookId: string,
    platform: "slack" | "github",
    payload: Record<string, unknown>,
    threadId: string | undefined,
    headers?: Record<string, string>,
  ): Promise<unknown> {
    const webhook = await client.fetchWebhook(webhookId);
    if (!webhook.token) throw new ToolError(`Webhook ${webhookId} has no token the bot can use.`);
    const query = new URLSearchParams({ wait: "true" });
    if (threadId) query.set("thread_id", threadId);
    return client.rest.post(Routes.webhookPlatform(webhook.id, webhook.token, platform), {
      body: payload,
      query,
      headers,
      auth: false,
    });
  }
};
