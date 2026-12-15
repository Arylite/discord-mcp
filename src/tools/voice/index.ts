import type { ToolFactory } from "../../context.js";
import { endStageInstanceTool } from "./end-stage-instance.js";
import { listVoiceStatesTool } from "./list-voice-states.js";
import { moveMemberVoiceTool } from "./move-member-voice.js";
import { setMemberVoiceStateTool } from "./set-member-voice-state.js";
import { startStageInstanceTool } from "./start-stage-instance.js";

export const voiceTools: ToolFactory = (context) => [
  listVoiceStatesTool(context),
  moveMemberVoiceTool(context),
  setMemberVoiceStateTool(context),
  startStageInstanceTool(context),
  endStageInstanceTool(context),
];
