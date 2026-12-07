import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createAppServer } from '../src/http/app.js';
import { Router } from '../src/http/router.js';
import { createRateLimiter } from '../src/lib/rateLimit.js';

describe('HTTP security controls', () => {
  const router = new Router();
  router.post('/api/auth/login', () => ({ status: 200, body: { ok: true } }));
  router.post('/api/checkin', () => ({ status: 200, body: { ok: true } }));
  const server = createAppServer({
    router,
    loginRateLimiter: createRateLimiter({ limit: 2, windowMs: 60_000 }),
    checkinRateLimiter: createRateLimiter({ limit: 1, windowMs: 60_000 }),
  });
  let baseUrl;

  before(async () => {
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  });

  function assertHeaders(response) {
    const policy = response.headers.get('content-security-policy');
    assert.ok(policy);
    assert.match(policy, /script-src 'self'/);
    assert.doesNotMatch(policy, /script-src[^;]*'unsafe-inline'/);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  }

  it('adds security headers to successful, error, and static responses', async () => {
    for (const path of ['/health', '/api/missing', '/', '/docs.html']) {
      const response = await fetch(`${baseUrl}${path}`);
      assertHeaders(response);
    }
  });

  it('limits login and check-in attempts independently', async () => {
    const login = () => fetch(`${baseUrl}/api/auth/login`, { method: 'POST' });
    assert.equal((await login()).status, 200);
    assert.equal((await login()).status, 200);
    const limitedLogin = await login();
    assert.equal(limitedLogin.status, 429);
    assert.equal((await limitedLogin.json()).error.code, 'RATE_LIMITED');
    assertHeaders(limitedLogin);

    const checkin = () => fetch(`${baseUrl}/api/checkin`, { method: 'POST' });
    assert.equal((await checkin()).status, 200);
    const limitedCheckin = await checkin();
    assert.equal(limitedCheckin.status, 429);
    assert.equal((await limitedCheckin.json()).error.code, 'RATE_LIMITED');
    assert.ok(limitedCheckin.headers.get('retry-after'));
  });
});
