export function createRateLimiter({ limit, windowMs, now = Date.now }) {
  if (!Number.isSafeInteger(limit) || limit < 1) throw new TypeError('limit must be a positive integer');
  if (!Number.isSafeInteger(windowMs) || windowMs < 1) throw new TypeError('windowMs must be a positive integer');
  const clients = new Map();

  return function consume(ip) {
    const key = String(ip || 'unknown');
    const currentTime = now();
    let bucket = clients.get(key);
    if (!bucket || currentTime - bucket.startedAt >= windowMs) {
      bucket = { startedAt: currentTime, count: 0 };
      clients.set(key, bucket);
    }
    if (bucket.count >= limit) {
      return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((bucket.startedAt + windowMs - currentTime) / 1000)) };
    }
    bucket.count += 1;
    return { allowed: true, remaining: limit - bucket.count };
  };
}
