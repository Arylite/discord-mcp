interface ToolStats {
  calls: number;
  errors: number;
  totalMs: number;
  maxMs: number;
}

export interface ToolMetrics {
  readonly tool: string;
  readonly calls: number;
  readonly errors: number;
  readonly avg_ms: number;
  readonly max_ms: number;
}

/** Per-tool call counts and durations, kept in memory for `get_server_stats`. */
export class Metrics {
  private readonly stats = new Map<string, ToolStats>();
  private readonly startedAt = Date.now();

  record(tool: string, durationMs: number, failed: boolean): void {
    const current = this.stats.get(tool) ?? { calls: 0, errors: 0, totalMs: 0, maxMs: 0 };
    current.calls++;
    if (failed) current.errors++;
    current.totalMs += durationMs;
    current.maxMs = Math.max(current.maxMs, durationMs);
    this.stats.set(tool, current);
  }

  snapshot(): { uptime_seconds: number; total_calls: number; tools: ToolMetrics[] } {
    const tools = [...this.stats.entries()]
      .map(([tool, s]) => ({
        tool,
        calls: s.calls,
        errors: s.errors,
        avg_ms: Math.round(s.totalMs / s.calls),
        max_ms: Math.round(s.maxMs),
      }))
      .sort((a, b) => b.calls - a.calls);
    return {
      uptime_seconds: Math.round((Date.now() - this.startedAt) / 1000),
      total_calls: tools.reduce((sum, t) => sum + t.calls, 0),
      tools,
    };
  }
}
