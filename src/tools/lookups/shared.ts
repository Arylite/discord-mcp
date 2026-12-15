import type { ToolContext } from "../../context.js";

export function prepare({ client }: ToolContext) {
  const applicationId = client.application.id;
  return { applicationId };
}
