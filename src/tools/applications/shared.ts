import { Routes } from "discord.js";
import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { freeObject } from "../../schemas.js";

export const COMMAND_TYPES = { chat_input: 1, user: 2, message: 3 } as const;

export const commandFields = {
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

export type CommandInput = {
  name?: string;
  description?: string;
  type?: keyof typeof COMMAND_TYPES;
  options?: Record<string, unknown>[];
  default_member_permissions?: string | null;
  nsfw?: boolean;
};

export function commandBody(input: CommandInput): Record<string, unknown> {
  return {
    name: input.name,
    description: input.description,
    type: input.type && COMMAND_TYPES[input.type],
    options: input.options,
    default_member_permissions: input.default_member_permissions,
    nsfw: input.nsfw,
  };
}

export function prepare({ client }: ToolContext) {
  const applicationId = client.application.id;
  const commandsRoute = (guildId?: string) =>
    guildId ? Routes.applicationGuildCommands(applicationId, guildId) : Routes.applicationCommands(applicationId);
  const commandRoute = (commandId: string, guildId?: string) =>
    guildId
      ? Routes.applicationGuildCommand(applicationId, guildId, commandId)
      : Routes.applicationCommand(applicationId, commandId);
  return { applicationId, commandsRoute, commandRoute };
}
