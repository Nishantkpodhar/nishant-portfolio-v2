import type {
  RateLimitResult,
  RateLimitStore,
} from "../services/rate-limit.store.js";

export class InMemoryRateLimitStore implements RateLimitStore {
  private readonly counters = new Map<string, RateLimitResult>();

  constructor(private readonly now: () => number = Date.now) {}

  async consume(scope: string, identity: string, windowMs: number): Promise<RateLimitResult> {
    const key = `${scope}\u0000${identity}`;
    const current = this.counters.get(key);
    const now = this.now();
    const counter = !current || current.resetAt.getTime() <= now
      ? { totalHits: 1, resetAt: new Date(now + windowMs) }
      : { totalHits: current.totalHits + 1, resetAt: current.resetAt };
    this.counters.set(key, counter);
    return counter;
  }
}
