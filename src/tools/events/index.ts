import type { ToolFactory } from "../../context.js";
import { createScheduledEventTool } from "./create-scheduled-event.js";
import { deleteScheduledEventTool } from "./delete-scheduled-event.js";
import { editScheduledEventTool } from "./edit-scheduled-event.js";
import { listEventSubscribersTool } from "./list-event-subscribers.js";
import { listScheduledEventsTool } from "./list-scheduled-events.js";

export const eventTools: ToolFactory = (context) => [
  listScheduledEventsTool(context),
  createScheduledEventTool(context),
  editScheduledEventTool(context),
  deleteScheduledEventTool(context),
  listEventSubscribersTool(context),
];
