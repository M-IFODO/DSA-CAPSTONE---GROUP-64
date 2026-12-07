import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { signTicketToken, verifyTicketToken } from '../src/lib/ticketToken.js';

const originalSecret = process.env.TICKET_SECRET;
const NOW = Date.parse('2026-12-07T12:00:00Z');

afterEach(() => {
  if (originalSecret === undefined) delete process.env.TICKET_SECRET;
  else process.env.TICKET_SECRET = originalSecret;
});

describe('ticket tokens', () => {
  it('signs a booking reference and issued-at time only', () => {
    process.env.TICKET_SECRET = 'ticket-secret-for-tests';
    const token = signTicketToken('ABC123', { now: () => NOW });
    assert.deepEqual(verifyTicketToken(token, { now: () => NOW }), {
      reference: 'ABC123',
      iat: Math.floor(NOW / 1000),
    });
  });

  it('rejects an edited token', () => {
    process.env.TICKET_SECRET = 'ticket-secret-for-tests';
    const [, signature] = signTicketToken('ABC123', { now: () => NOW }).split('.');
    const editedPayload = Buffer.from(JSON.stringify({ reference: 'XYZ999', iat: Math.floor(NOW / 1000) })).toString('base64url');
    assert.equal(verifyTicketToken(`${editedPayload}.${signature}`, { now: () => NOW }), null);
  });

  it('rejects a made up token', () => {
    process.env.TICKET_SECRET = 'ticket-secret-for-tests';
    assert.equal(verifyTicketToken('not-a-ticket-token', { now: () => NOW }), null);
  });

  it('rejects a token signed with another secret', () => {
    process.env.TICKET_SECRET = 'ticket-secret-for-tests';
    const token = signTicketToken('ABC123', { now: () => NOW });
    process.env.TICKET_SECRET = 'a-different-ticket-secret';
    assert.equal(verifyTicketToken(token, { now: () => NOW }), null);
  });

  it('fails clearly when TICKET_SECRET is missing', () => {
    delete process.env.TICKET_SECRET;
    assert.throws(() => signTicketToken('ABC123'), /TICKET_SECRET is required/);
    assert.throws(() => verifyTicketToken('anything'), /TICKET_SECRET is required/);
  });
});
