import { z } from "zod";
import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { channelTree, flatChannels } from "./tree.js";

export const listChannelsTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "list_channels",
    title: "List channels",
    description:
      "List the channels of a guild. By default as a tree: each category with its channels in display order, plus the channels that have no category. Use layout=flat for one list ordered by position.",
    access: "read",
    untrusted: true,
    input: {
      guild_id: guildIdField,
      layout: z.enum(["tree", "flat"]).default("tree"),
    },
    handler: async ({ guild_id, layout }) => {
      // The gateway keeps every guild channel in cache, so this needs no API request.
      const guild = resolve.guild(guild_id);
      return layout === "flat" ? flatChannels(guild) : channelTree(guild);
    },
  });
