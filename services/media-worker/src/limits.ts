/** Sliding-window limiter: at most `max` calls per `windowMs` per key. */
export function createRateLimiter(max: number, windowMs: number) {
  const hits = new Map<string, number[]>();

  return function allow(key: string, now = Date.now()): boolean {
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      hits.set(key, recent);
      return false;
    }
    recent.push(now);
    hits.set(key, recent);

    // Keep memory bounded on long-running servers.
    if (hits.size > 10_000) {
      for (const [k, times] of hits) {
        if (times.every((t) => now - t >= windowMs)) hits.delete(k);
      }
    }
    return true;
  };
}

/** Counting semaphore without waiting: acquire() fails when all slots are busy. */
export function createSlots(size: number) {
  let used = 0;
  return {
    acquire(): boolean {
      if (used >= size) return false;
      used++;
      return true;
    },
    release(): void {
      used = Math.max(0, used - 1);
    },
  };
}
