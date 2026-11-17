/**
 * Fixed-window, in-memory rate limiter. On Vercel each function instance has
 * its own memory, so this is a best-effort first line only; use the Vercel
 * Firewall rate-limit rules (see docs/VERCEL.md) for a global limit.
 */
export class RateLimiter {
  private hits = new Map<string, { count: number; reset: number }>();
  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
    private readonly maxKeys = 10_000,
    private readonly now: () => number = Date.now,
  ) {}

  check(key: string): { ok: boolean; remaining: number; retryAfter: number } {
    const t = this.now();
    let entry = this.hits.get(key);
    if (!entry || entry.reset <= t) {
      if (!entry && this.hits.size >= this.maxKeys) this.evict(t);
      entry = { count: 0, reset: t + this.windowMs };
      this.hits.set(key, entry);
    }
    entry.count += 1;
    const ok = entry.count <= this.limit;
    return { ok, remaining: Math.max(0, this.limit - entry.count), retryAfter: ok ? 0 : Math.ceil((entry.reset - t) / 1000) };
  }

  private evict(t: number) {
    for (const [k, v] of this.hits) if (v.reset <= t) this.hits.delete(k);
    if (this.hits.size >= this.maxKeys) {
      const oldest = this.hits.keys().next().value;
      if (oldest !== undefined) this.hits.delete(oldest);
    }
  }
}

export const formLimiter = new RateLimiter(Number(process.env.FORM_RATE_LIMIT) || 5, 10 * 60 * 1000);
export const webhookLimiter = new RateLimiter(120, 60 * 1000);
