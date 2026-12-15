export type LogLevel = "silent" | "error" | "info" | "debug";

const RANK: Record<LogLevel, number> = { silent: 0, error: 1, info: 2, debug: 3 };

export interface Logger {
  error(message: string): void;
  info(message: string): void;
  debug(message: string): void;
}

/** Logs to stderr only: stdout carries the MCP protocol. */
export function createLogger(level: LogLevel, write: (line: string) => void = console.error): Logger {
  const emit =
    (name: LogLevel) =>
    (message: string): void => {
      if (RANK[name] <= RANK[level]) write(`[discord-mcp] ${message}`);
    };
  return { error: emit("error"), info: emit("info"), debug: emit("debug") };
}
