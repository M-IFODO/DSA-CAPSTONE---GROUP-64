import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createRateLimiter } from '../src/lib/rateLimit.js';

describe('per-IP rate limit', () => {
  it('allows the limit, blocks the next attempt, then resets after the window', () => {
    let time = 1000;
    const limit = createRateLimiter({ limit: 2, windowMs: 5000, now: () => time });
    assert.deepEqual(limit('192.0.2.1'), { allowed: true, remaining: 1 });
    assert.deepEqual(limit('192.0.2.1'), { allowed: true, remaining: 0 });
    assert.deepEqual(limit('192.0.2.1'), { allowed: false, retryAfterSeconds: 5 });
    assert.deepEqual(limit('192.0.2.2'), { allowed: true, remaining: 1 });
    time += 5000;
    assert.deepEqual(limit('192.0.2.1'), { allowed: true, remaining: 1 });
  });
});
