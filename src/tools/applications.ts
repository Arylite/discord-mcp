import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolFactory } from "../context.js";
import { urlToDataUri } from "../media.js";
import { freeObject, guildIdField, snowflake } from "../schemas.js";
import { defineTool } from "../tooling.js";

const COMMAND_TYPES = { chat_input: 1, user: 2, message: 3 } as const;

const commandFields = {
  name: z.string().min(1).max(32).describe("Lowercase, no spaces for chat_input commands."),
  description: z.string().max(100).optional().describe("Required for chat_input commands, empty for user/message."),
  type: z.enum(["chat_input", "user", "message"]).default("chat_input"),
  options: z
    .array(freeObject)
    .optional()
    .describe("Discord ApplicationCommandOption objects (type, name, description, required, choices, options...)."),
  default_member_permissions: z.string().nullable().optional().describe("Permission bitfield as a string."),
  nsfw: z.boolean().optional(),
};

type CommandInput = {
  name?: string;
  description?: string;
  type?: keyof typeof COMMAND_TYPES;
  options?: Record<string, unknown>[];
  default_member_permissions?: string | null;
  nsfw?: boolean;
};

function commandBody(input: CommandInput): Record<string, unknown> {
  return {
    name: input.name,
    description: input.description,
    type: input.type && COMMAND_TYPES[input.type],
    options: input.options,
    default_member_permissions: input.default_member_permissions,
    nsfw: input.nsfw,
  };
}

export const applicationTools: ToolFactory = ({ client, resolve }) => {
  const applicationId = client.application.id;
  const commandsRoute = (guildId?: string) =>
    guildId ? Routes.applicationGuildCommands(applicationId, guildId) : Routes.applicationCommands(applicationId);
  const commandRoute = (commandId: string, guildId?: string) =>
    guildId
      ? Routes.applicationGuildCommand(applicationId, guildId, commandId)
      : Routes.applicationCommand(applicationId, commandId);

  return [
    defineTool({
      name: "get_application_info",
      title: "Get application info",
      description: "Read the bot application's settings: description, tags, install params, flags.",
      access: "read",
      input: {},
      handler: async () => client.rest.get(Routes.currentApplication()),
    }),

    defineTool({
      name: "edit_application_info",
      title: "Edit application info",
      description: "Edit the bot application's description, tags or custom install URL.",
      access: "write",
      input: {
        description: z.string().max(400).optional(),
        tags: z.array(z.string().max(20)).max(5).optional(),
        custom_install_url: z.url().optional(),
      },
      handler: async (body) => client.rest.patch(Routes.currentApplication(), { body }),
    }),

    defineTool({
      name: "list_application_commands",
      title: "List slash commands",
      description: "List the bot's global slash/context-menu commands, or those of one guild when guild_id is given.",
      access: "read",
      input: { guild_id: guildIdField.describe("Guild commands; omit for global commands.") },
      handler: async ({ guild_id }) => client.rest.get(commandsRoute(guild_id)),
    }),

    defineTool({
      name: "create_application_command",
      title: "Create slash command",
      description:
        "Register a slash command or context-menu command (globally, or in one guild for instant availability). The MCP server does not answer interactions: pair this with a bot that handles them.",
      access: "write",
      input: { guild_id: guildIdField.describe("Register in this guild only; omit for global."), ...commandFields },
      handler: async ({ guild_id, ...command }) =>
        client.rest.post(commandsRoute(guild_id), { body: commandBody(command) }),
    }),

    defineTool({
      name: "edit_application_command",
      title: "Edit slash command",
      description: "Edit a registered command.",
      access: "write",
      input: {
        guild_id: guildIdField.describe("Guild of the command; omit for a global command."),
        command_id: snowflake,
        ...Object.fromEntries(Object.entries(commandFields).map(([key, schema]) => [key, schema.optional()])),
      },
      handler: async ({ guild_id, command_id, ...command }) =>
        client.rest.patch(commandRoute(command_id, guild_id), { body: commandBody(command as CommandInput) }),
    }),

    defineTool({
      name: "delete_application_command",
      title: "Delete slash command",
      description: "Delete a registered command.",
      access: "destructive",
      input: {
        guild_id: guildIdField.describe("Guild of the command; omit for a global command."),
        command_id: snowflake,
      },
      handler: async ({ guild_id, command_id }) => {
        await client.rest.delete(commandRoute(command_id, guild_id));
        return `Deleted command ${command_id}.`;
      },
    }),

    defineTool({
      name: "overwrite_application_commands",
      title: "Replace all slash commands",
      description:
        "Bulk-overwrite ALL commands of a scope (global, or one guild) with the given list. Commands not listed are deleted.",
      access: "destructive",
      input: {
        guild_id: guildIdField.describe("Overwrite this guild's commands; omit for global."),
        commands: z.array(z.object(commandFields)).max(100),
      },
      handler: async ({ guild_id, commands }) =>
        client.rest.put(commandsRoute(guild_id), { body: commands.map(commandBody) }),
    }),

    defineTool({
      name: "get_command_permissions",
      title: "Get command permissions",
      description: "Read the permission overwrites of the bot's commands in a guild (all commands, or one).",
      access: "read",
      input: { guild_id: guildIdField, command_id: snowflake.optional() },
      handler: async ({ guild_id, command_id }) => {
        const guild = resolve.guild(guild_id);
        const route = command_id
          ? Routes.applicationCommandPermissions(applicationId, guild.id, command_id)
          : Routes.guildApplicationCommandsPermissions(applicationId, guild.id);
        return client.rest.get(route);
      },
    }),

    defineTool({
      name: "get_role_connection_metadata",
      title: "Get role connection metadata",
      description: "Read the linked-role metadata schema of the application.",
      access: "read",
      input: {},
      handler: async () => client.rest.get(Routes.applicationRoleConnectionMetadata(applicationId)),
    }),

    defineTool({
      name: "set_role_connection_metadata",
      title: "Set role connection metadata",
      description: "Replace the application's linked-role metadata records (max 5).",
      access: "write",
      input: {
        records: z
          .array(
            z.object({
              type: z.number().int().min(1).max(8),
              key: z.string().regex(/^[a-z0-9_]{1,50}$/),
              name: z.string().min(1).max(100),
              description: z.string().min(1).max(200),
            }),
          )
          .max(5),
      },
      handler: async ({ records }) =>
        client.rest.put(Routes.applicationRoleConnectionMetadata(applicationId), { body: records }),
    }),

    defineTool({
      name: "list_application_emojis",
      title: "List application emojis",
      description: "List the emojis owned by the application (usable in any guild).",
      access: "read",
      input: {},
      handler: async () => client.rest.get(Routes.applicationEmojis(applicationId)),
    }),

    defineTool({
      name: "create_application_emoji",
      title: "Create application emoji",
      description: "Create an application-owned emoji from an image URL.",
      access: "write",
      input: { name: z.string().min(2).max(32).regex(/^\w+$/), image_url: z.url() },
      handler: async ({ name, image_url }) =>
        client.rest.post(Routes.applicationEmojis(applicationId), {
          body: { name, image: await urlToDataUri(image_url) },
        }),
    }),

    defineTool({
      name: "delete_application_emoji",
      title: "Delete application emoji",
      description: "Delete an application-owned emoji.",
      access: "destructive",
      input: { emoji_id: snowflake },
      handler: async ({ emoji_id }) => {
        await client.rest.delete(Routes.applicationEmoji(applicationId, emoji_id));
        return `Deleted application emoji ${emoji_id}.`;
      },
    }),

    defineTool({
      name: "list_skus",
      title: "List SKUs",
      description: "List the premium offers (SKUs) of the application.",
      access: "read",
      input: {},
      handler: async () => client.rest.get(Routes.skus(applicationId)),
    }),

    defineTool({
      name: "list_entitlements",
      title: "List entitlements",
      description: "List purchases/entitlements of the application, optionally filtered.",
      access: "read",
      input: {
        user_id: snowflake.optional(),
        guild_id: snowflake.optional(),
        sku_ids: z.array(snowflake).optional(),
        exclude_ended: z.boolean().optional(),
        limit: z.number().int().min(1).max(100).default(50),
      },
      handler: async ({ user_id, guild_id, sku_ids, exclude_ended, limit }) => {
        const query = new URLSearchParams({ limit: String(limit) });
        if (user_id) query.set("user_id", user_id);
        if (guild_id) query.set("guild_id", guild_id);
        if (sku_ids?.length) query.set("sku_ids", sku_ids.join(","));
        if (exclude_ended !== undefined) query.set("exclude_ended", String(exclude_ended));
        return client.rest.get(Routes.entitlements(applicationId), { query });
      },
    }),

    defineTool({
      name: "create_test_entitlement",
      title: "Create test entitlement",
      description: "Grant a test entitlement of a SKU to a user or guild, to test premium features.",
      access: "write",
      input: { sku_id: snowflake, owner_id: snowflake, owner_type: z.enum(["guild", "user"]) },
      handler: async ({ sku_id, owner_id, owner_type }) =>
        client.rest.post(Routes.entitlements(applicationId), {
          body: { sku_id, owner_id, owner_type: owner_type === "guild" ? 1 : 2 },
        }),
    }),

    defineTool({
      name: "delete_test_entitlement",
      title: "Delete test entitlement",
      description: "Delete a test entitlement.",
      access: "destructive",
      input: { entitlement_id: snowflake },
      handler: async ({ entitlement_id }) => {
        await client.rest.delete(Routes.entitlement(applicationId, entitlement_id));
        return `Deleted entitlement ${entitlement_id}.`;
      },
    }),

    defineTool({
      name: "consume_entitlement",
      title: "Consume entitlement",
      description: "Mark a one-time purchase entitlement as consumed.",
      access: "write",
      input: { entitlement_id: snowflake },
      handler: async ({ entitlement_id }) => {
        await client.rest.post(Routes.consumeEntitlement(applicationId, entitlement_id));
        return `Consumed entitlement ${entitlement_id}.`;
      },
    }),
  ];
};
