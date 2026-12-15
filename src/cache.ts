/**
 * Short-lived cache for tool results.
 *
 * - Stores the promise, so identical calls made at the same time share one Discord request.
 * - Failures are never cached.
 * - Cleared as a whole after any write and when Discord reports a change (see invalidation.ts),
 *   so a cached read is never older than the last known change or the TTL.
 */
export interface CacheStats {
  readonly enabled: boolean;
  readonly default_ttl_seconds: number;
  readonly entries: number;
  readonly hits: number;
  readonly misses: number;
  readonly hit_rate: number;
  readonly invalidations: number;
}

interface Entry {
  readonly expiresAt: number;
  readonly value: Promise<unknown>;
}

export class ResultCache {
  private readonly entries = new Map<string, Entry>();
  private hits = 0;
  private misses = 0;
  private invalidations = 0;

  constructor(
    private readonly defaultTtlMs: number,
    private readonly maxEntries = 500,
    private readonly now: () => number = Date.now,
  ) {}

  get enabled(): boolean {
    return this.defaultTtlMs > 0;
  }

  get defaultTtlSeconds(): number {
    return this.defaultTtlMs / 1000;
  }

  async getOrCompute<T>(key: string, ttlMs: number, compute: () => Promise<T>): Promise<T> {
    const current = this.now();
    const cached = this.entries.get(key);
    if (cached && cached.expiresAt > current) {
      this.hits++;
      return cached.value as Promise<T>;
    }

    this.misses++;
    const value = compute();
    this.entries.delete(key);
    this.entries.set(key, { expiresAt: current + ttlMs, value });
    this.evictOverflow();
    value.catch(() => {
      if (this.entries.get(key)?.value === value) this.entries.delete(key);
    });
    return value;
  }

  /** Drops only the entries of the named tools (keys start with "tool_name:"). */
  clearTools(tools: ReadonlySet<string>): void {
    let dropped = false;
    for (const key of this.entries.keys()) {
      if (tools.has(key.slice(0, key.indexOf(":")))) {
        this.entries.delete(key);
        dropped = true;
      }
    }
    if (dropped) this.invalidations++;
  }

  clear(): void {
    if (this.entries.size > 0) this.invalidations++;
    this.entries.clear();
  }

  stats(): CacheStats {
    const lookups = this.hits + this.misses;
    return {
      enabled: this.enabled,
      default_ttl_seconds: this.defaultTtlSeconds,
      entries: this.entries.size,
      hits: this.hits,
      misses: this.misses,
      hit_rate: lookups === 0 ? 0 : Math.round((this.hits / lookups) * 1000) / 1000,
      invalidations: this.invalidations,
    };
  }

  /** Drops the oldest entries (Map keeps insertion order) once the cache is over its size limit. */
  private evictOverflow(): void {
    while (this.entries.size > this.maxEntries) {
      const oldest = this.entries.keys().next();
      if (oldest.done) return;
      this.entries.delete(oldest.value);
    }
  }
}

/** JSON with sorted keys, so the same arguments always produce the same cache key. */
export function stableStringify(value: unknown): string {
  return JSON.stringify(value, (_key, nested: unknown) => {
    if (nested && typeof nested === "object" && !Array.isArray(nested)) {
      return Object.fromEntries(Object.entries(nested).sort(([a], [b]) => a.localeCompare(b)));
    }
    return nested;
  });
}
