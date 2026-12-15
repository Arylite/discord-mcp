#!/usr/bin/env node
// Measures how much of Discord's REST API has a typed tool, per HTTP operation.
//   npm run build && node scripts/coverage.mjs [--list]
//
// Denominator: every (route helper, HTTP method, path) documented in discord-api-types, the official route
// list used by discord.js. Each operation is classified as:
//   typed - a dedicated tool performs it (tool names are verified against the built server)
//   n/a   - cannot be done with a bot token (user OAuth/Bearer, interaction tokens, group DMs) or is deprecated
//   raw   - only reachable through discord_api_get / discord_api_request (should stay empty)
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { Routes } from "discord.js";
import { ResultCache } from "../dist/cache.js";
import { createServer } from "../dist/server.js";

/**
 * route -> ["METHOD[:hint] tool"]. A hint narrows the entry to operations whose path contains it
 * (or, with a leading "!", does not contain it). Without a hint the entry covers every operation of that method.
 */
const typed = {
  applicationRoleConnectionMetadata: ["GET get_role_connection_metadata", "PUT set_role_connection_metadata"],
  guildAutoModerationRules: ["GET list_automod_rules", "POST create_automod_rule"],
  guildAutoModerationRule: ["GET get_automod_rule", "PATCH edit_automod_rule", "DELETE delete_automod_rule"],
  guildAuditLog: ["GET get_audit_log"],
  channel: ["GET get_channel", "PATCH edit_channel", "DELETE delete_channel"],
  channelMessages: ["GET read_messages", "POST send_message"],
  channelMessage: ["GET get_message", "PATCH edit_message", "DELETE delete_message"],
  channelMessageCrosspost: ["POST crosspost_message"],
  channelMessageOwnReaction: ["PUT add_reaction", "DELETE remove_reaction"],
  channelMessageUserReaction: ["DELETE remove_reaction"],
  channelMessageReaction: ["GET list_reaction_users", "DELETE clear_reactions"],
  channelMessageAllReactions: ["DELETE clear_reactions"],
  channelBulkDelete: ["POST bulk_delete_messages"],
  channelPermission: ["PUT set_channel_permissions", "DELETE remove_channel_permissions"],
  channelPermissionsMember: ["GET get_channel_permissions_for_member"],
  channelPermissionsRole: ["GET get_channel_permissions_for_role"],
  channelInvites: ["GET list_channel_invites", "POST create_invite"],
  channelFollowers: ["POST follow_announcement_channel"],
  channelTyping: ["POST send_typing"],
  channelMessagesPins: ["GET list_pinned_messages"],
  channelMessagesPin: ["PUT pin_message", "DELETE unpin_message"],
  channelPins: ["GET list_pinned_messages"],
  channelPin: ["PUT pin_message", "DELETE unpin_message"],
  channelVoiceStatus: ["PUT set_voice_channel_status"],
  guildEmojis: ["GET list_emojis", "POST create_emoji"],
  guildEmoji: ["GET get_emoji", "PATCH edit_emoji", "DELETE delete_emoji"],
  guilds: ["POST create_guild"],
  guild: ["GET get_guild_info", "PATCH edit_guild", "DELETE delete_guild"],
  guildPreview: ["GET get_guild_preview"],
  guildChannels: ["GET list_channels", "POST create_channel", "PATCH reorder_channels"],
  guildMember: [
    "GET get_member",
    "PUT add_guild_member",
    "PATCH:@me edit_bot_guild_profile",
    "PATCH:!@me edit_member",
    "DELETE kick_member",
  ],
  guildPermissionsMember: ["GET get_guild_permissions_for_member"],
  guildPermissionsRole: ["GET get_guild_permissions_for_role"],
  guildMembers: ["GET list_members"],
  guildMembersSearch: ["GET search_members"],
  guildMessagesSearch: ["GET search_guild_messages"],
  guildCurrentMemberNickname: ["PATCH set_bot_nickname"],
  guildMemberRole: ["PUT add_role_to_member", "DELETE remove_role_from_member"],
  guildMFA: ["POST set_guild_mfa_level"],
  guildBans: ["GET list_bans"],
  guildBan: ["GET get_ban", "PUT ban_member", "DELETE unban_member"],
  guildBulkBan: ["POST ban_members_bulk"],
  guildRoles: ["GET list_roles", "POST create_role", "PATCH reorder_roles"],
  guildRole: ["GET get_role", "PATCH edit_role", "DELETE delete_role"],
  guildRoleMemberCounts: ["GET get_role_member_counts"],
  guildPrune: ["GET prune_members", "POST prune_members"],
  guildVoiceRegions: ["GET list_voice_regions"],
  voiceRegions: ["GET list_voice_regions"],
  guildInvites: ["GET list_invites"],
  guildIntegrations: ["GET list_integrations"],
  guildIntegration: ["DELETE delete_integration"],
  guildWidgetSettings: ["GET get_guild_widget_settings", "PATCH edit_guild_widget_settings"],
  guildWidgetJSON: ["GET get_guild_widget"],
  guildWidgetImage: ["GET get_guild_widget_image"],
  guildVanityUrl: ["GET get_vanity_url"],
  invite: ["GET get_invite", "DELETE delete_invite"],
  inviteTargetUsers: ["GET get_invite_target_users", "PUT set_invite_target_users"],
  inviteTargetUser: ["PUT add_invite_target_user", "DELETE remove_invite_target_user"],
  inviteTargetUsersBulkAdd: ["POST add_invite_target_users_bulk"],
  inviteTargetUsersBulkDelete: ["POST remove_invite_target_users_bulk"],
  inviteTargetUsersJobStatus: ["GET get_invite_target_users_job_status"],
  template: ["GET get_template", "POST create_guild_from_template"],
  guildTemplates: ["GET list_templates", "POST create_template"],
  guildTemplate: ["PUT sync_template", "PATCH edit_template", "DELETE delete_template"],
  pollAnswerVoters: ["GET list_poll_answer_voters"],
  expirePoll: ["POST end_poll"],
  threads: ["POST create_thread"],
  guildActiveThreads: ["GET list_active_threads"],
  channelThreads: ["GET list_archived_threads"],
  channelJoinedArchivedThreads: ["GET list_joined_private_archived_threads"],
  threadMembers: [
    "GET:{user get_thread_member",
    "GET:!{user list_thread_members",
    "PUT:@me join_thread",
    "PUT:!@me add_thread_member",
    "DELETE:@me leave_thread",
    "DELETE:!@me remove_thread_member",
  ],
  user: ["GET:@me get_bot_info", "GET:!@me get_user", "PATCH edit_bot_profile"],
  userGuilds: ["GET list_guilds"],
  userGuild: ["DELETE leave_guild"],
  userChannels: ["POST create_dm_channel"],
  channelWebhooks: ["GET list_webhooks", "POST create_webhook"],
  guildWebhooks: ["GET list_webhooks"],
  webhook: ["GET get_webhook", "PATCH edit_webhook", "DELETE delete_webhook", "POST execute_webhook"],
  webhookMessage: ["GET get_webhook_message", "PATCH edit_webhook_message", "DELETE delete_webhook_message"],
  webhookPlatform: ["POST:/slack execute_webhook_slack", "POST:/github execute_webhook_github"],
  gateway: ["GET get_gateway_url"],
  gatewayBot: ["GET get_gateway_info"],
  oauth2CurrentApplication: ["GET get_application_info"],
  applicationCommands: [
    "GET list_application_commands",
    "PUT overwrite_application_commands",
    "POST create_application_command",
  ],
  applicationCommand: [
    "GET get_application_command",
    "PATCH edit_application_command",
    "DELETE delete_application_command",
  ],
  applicationGuildCommands: [
    "GET list_application_commands",
    "PUT overwrite_application_commands",
    "POST create_application_command",
  ],
  applicationGuildCommand: [
    "GET get_application_command",
    "PATCH edit_application_command",
    "DELETE delete_application_command",
  ],
  guildApplicationCommandsPermissions: ["GET get_command_permissions"],
  applicationCommandPermissions: ["GET get_command_permissions"],
  guildMemberVerification: ["GET get_member_verification_form", "PATCH edit_member_verification_form"],
  guildVoiceState: ["GET get_voice_state", "PATCH set_stage_voice_state"],
  guildWelcomeScreen: ["GET get_welcome_screen", "PATCH edit_welcome_screen"],
  stageInstances: ["POST start_stage_instance"],
  stageInstance: ["GET get_stage_instance", "PATCH edit_stage_instance", "DELETE end_stage_instance"],
  sticker: ["GET get_sticker"],
  stickerPacks: ["GET list_sticker_packs"],
  stickerPack: ["GET get_sticker_pack"],
  guildStickers: ["GET list_stickers", "POST create_sticker"],
  guildSticker: ["GET get_guild_sticker", "PATCH edit_sticker", "DELETE delete_sticker"],
  guildScheduledEvents: ["GET list_scheduled_events", "POST create_scheduled_event"],
  guildScheduledEvent: ["GET get_scheduled_event", "PATCH edit_scheduled_event", "DELETE delete_scheduled_event"],
  guildScheduledEventUsers: ["GET list_event_subscribers"],
  guildOnboarding: ["GET get_guild_onboarding", "PUT edit_guild_onboarding"],
  guildIncidentActions: ["PUT set_incident_actions"],
  currentApplication: ["GET get_application_info", "PATCH edit_application_info"],
  applicationActivityInstance: ["GET get_activity_instance"],
  entitlements: ["GET list_entitlements", "POST create_test_entitlement"],
  entitlement: ["GET get_entitlement", "DELETE delete_test_entitlement"],
  skus: ["GET list_skus"],
  consumeEntitlement: ["POST consume_entitlement"],
  applicationEmojis: ["GET list_application_emojis", "POST create_application_emoji"],
  applicationEmoji: ["GET get_application_emoji", "PATCH edit_application_emoji", "DELETE delete_application_emoji"],
  skuSubscriptions: ["GET list_sku_subscriptions"],
  skuSubscription: ["GET get_sku_subscription"],
  sendSoundboardSound: ["POST play_soundboard_sound"],
  soundboardDefaultSounds: ["GET list_default_soundboard_sounds"],
  guildSoundboardSounds: ["GET list_soundboard_sounds", "POST create_soundboard_sound"],
  guildSoundboardSound: ["GET get_soundboard_sound", "PATCH edit_soundboard_sound", "DELETE delete_soundboard_sound"],
  lobbies: ["POST create_lobby"],
  lobby: ["GET get_lobby", "PATCH edit_lobby", "DELETE delete_lobby"],
  lobbyMember: ["PUT set_lobby_member", "DELETE:!@me remove_lobby_member"],
  lobbyMembersBulk: ["POST bulk_update_lobby_members"],
  lobbyMemberInvites: ["POST create_lobby_member_invite"],
  lobbyChannelLinking: ["PATCH link_lobby_channel"],
  lobbyMessages: ["GET list_lobby_messages", "POST send_lobby_message"],
  lobbyMessageModerationMetadata: ["PUT set_lobby_message_moderation_metadata"],
};

/** Whole routes that a bot token cannot use. */
const notApplicableRoutes = {
  channelRecipient: "group DMs are not available to bots",
  userApplicationRoleConnection: "needs a user OAuth2 token",
  userGuildMember: "needs a user OAuth2 token",
  userConnections: "needs a user OAuth2 token",
  interactionCallback: "needs a live interaction token, which only the process receiving the interaction has",
  nitroStickerPacks: "deprecated alias of stickerPacks",
  oauth2CurrentAuthorization: "OAuth2 flow",
  oauth2Authorization: "OAuth2 flow",
  oauth2TokenExchange: "OAuth2 flow",
  oauth2TokenRevocation: "OAuth2 flow",
  applicationUserIdentityProfile: "needs a user identity context",
  userApplicationIdentities: "needs a user identity context",
  applicationIdentities: "needs a user identity context",
  userApplicationIdentityDelete: "needs a user identity context",
};

/** Individual operations a bot token cannot perform: [route, METHOD[:hint], reason]. */
const notApplicableOperations = [
  ["lobbies", "PUT", "needs a user Bearer token (sdk.social_layer scope)"],
  ["lobbyMember", "DELETE:@me", "needs a user Bearer token (sdk.social_layer scope)"],
  ["guildApplicationCommandsPermissions", "PUT", "needs a user Bearer token with Manage Guild"],
  ["applicationCommandPermissions", "PUT", "needs a user Bearer token with Manage Guild"],
];

/** Interaction-token webhooks are only usable by the process that received the interaction. */
const isInteractionWebhookOperation = (path) => path.includes("interaction.token") || path.includes("@original");

function matchesHint(method, path, spec) {
  const [specMethod, hint] = spec.split(":", 2);
  if (specMethod !== method) return false;
  if (!hint) return true;
  return hint.startsWith("!") ? !path.includes(hint.slice(1)) : path.includes(hint);
}

function readOperations(routeNames) {
  const require = createRequire(import.meta.url);
  const entry = require.resolve("discord-api-types/v10");
  const packageRoot = entry.slice(0, entry.lastIndexOf("discord-api-types") + "discord-api-types".length);
  const typesFile = join(packageRoot, "_generated_", "rest", "v10", "interfaces.d.ts");
  const source = readFileSync(typesFile, "utf8");
  const operations = [];
  for (const match of source.matchAll(/\/\*\*((?:(?!\*\/)[\s\S])*?)\*\/\s*(\w+)\(([^)]*)\)\s*:/g)) {
    const [, doc, route] = match;
    if (!routeNames.has(route)) continue;
    for (const op of doc.matchAll(/^\s*\*\s*-\s*(GET|POST|PUT|PATCH|DELETE)\s+`([^`]+)`/gm)) {
      operations.push({ route, method: op[1], path: op[2] });
    }
  }
  return operations;
}

const routeNames = new Set(Object.keys(Routes));
const operations = readOperations(routeNames);
const problems = [];

// Every route helper must be known to this script, so new Discord routes are noticed.
for (const route of routeNames) {
  if (!(route in typed) && !(route in notApplicableRoutes)) problems.push(`Unclassified route: ${route}`);
}
for (const route of [...Object.keys(typed), ...Object.keys(notApplicableRoutes)]) {
  if (!routeNames.has(route)) problems.push(`Classified route no longer exists in discord-api-types: ${route}`);
}

// Every tool referenced must exist in the built server (all toolsets, not read-only).
const fakeClient = { application: { id: "0" }, user: { id: "0" }, guilds: { cache: new Map() }, rest: {} };
const { toolNames } = createServer({
  client: fakeClient,
  config: { readOnly: false, toolsets: undefined, maxOutputChars: 1000 },
  resolve: {},
  cache: new ResultCache(0),
});
const toolSet = new Set(toolNames);
for (const [route, specs] of Object.entries(typed)) {
  for (const spec of specs) {
    const tool = spec.split(" ")[1];
    if (!toolSet.has(tool)) problems.push(`Route ${route} references missing tool ${tool}`);
  }
}

const notApplicable = [];
const covered = [];
const uncovered = [];
for (const op of operations) {
  const label = `${op.method} ${op.path} (${op.route})`;
  if (op.route in notApplicableRoutes) {
    notApplicable.push({ label, reason: notApplicableRoutes[op.route] });
    continue;
  }
  const excluded = notApplicableOperations.find(
    ([route, spec]) => route === op.route && matchesHint(op.method, op.path, spec),
  );
  if (excluded) {
    notApplicable.push({ label, reason: excluded[2] });
    continue;
  }
  if (isInteractionWebhookOperation(op.path)) {
    notApplicable.push({ label, reason: "interaction-token webhook" });
    continue;
  }
  const tool = (typed[op.route] ?? []).find((spec) => matchesHint(op.method, op.path, spec.split(" ")[0]));
  if (tool) covered.push({ label, tool: tool.split(" ")[1] });
  else uncovered.push(label);
}

const applicable = covered.length + uncovered.length;
console.log(`Discord REST operations documented in discord-api-types: ${operations.length}`);
console.log(`  not usable with a bot token: ${notApplicable.length}`);
console.log(`  applicable:                  ${applicable}`);
console.log(`  with a typed tool:           ${covered.length}  (${((covered.length / applicable) * 100).toFixed(1)}%)`);
console.log(`  without a typed tool:        ${uncovered.length}`);
console.log(`Tools in server: ${toolNames.length}`);

if (process.argv.includes("--list")) {
  console.log("\nNot usable with a bot token:");
  for (const item of notApplicable) console.log(`  ${item.label}: ${item.reason}`);
}
if (uncovered.length > 0) {
  console.error("\nOperations without a typed tool:");
  for (const label of uncovered) console.error(`  ${label}`);
}
if (problems.length > 0) {
  console.error(`\n${problems.length} problem(s):`);
  for (const problem of problems) console.error(`  - ${problem}`);
}
process.exit(problems.length > 0 || uncovered.length > 0 ? 1 : 0);
