import type { ToolContext } from "../../context.js";
import { guildIdField } from "../../schemas.js";
import { defineTool } from "../../tooling.js";
import { exportLayout } from "./export-layout.js";

export const exportServerTool = ({ resolve }: ToolContext) =>
  defineTool({
    name: "export_server",
    title: "Export server layout",
    description:
      "Export the roles, categories, channels (with topics, limits, forum settings) and permission overwrites of a guild as a layout object that import_server can recreate in the same or another guild. Roles in permission overwrites are referenced by name. Members, messages and settings are not exported.",
    access: "read",
    input: { guild_id: guildIdField },
    handler: async ({ guild_id }) => exportLayout(resolve.guild(guild_id)),
  });
