import { Routes } from "discord.js";
import type { ToolContext } from "../../context.js";
import { snowflake } from "../../schemas.js";
import { defineTool } from "../../tooling.js";

export const createDmChannelTool = ({ client }: ToolContext) =>
  defineTool({
    name: "create_dm_channel",
    title: "Open DM channel",
    description: "Open (or get) the DM channel with a user and return its id.",
    access: "write",
    input: { user_id: snowflake },
    handler: async ({ user_id }) => client.rest.post(Routes.userChannels(), { body: { recipient_id: user_id } }),
  });
