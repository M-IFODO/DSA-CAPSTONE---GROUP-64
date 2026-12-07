import { after, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createTicketingServer } from '../src/server.js';
import { signToken } from '../src/lib/token.js';
import { signTicketToken } from '../src/lib/ticketToken.js';
import { createSqliteRepository } from '../src/repositories/sqlite.js';

const AUTH_SECRET = 'test-auth-secret-for-checkin';
const TICKET_SECRET = process.env.TICKET_SECRET;
process.env.TICKET_SECRET = 'test-ticket-secret-for-checkin';
const userToken = (sub, role) => signToken({ sub, role }, AUTH_SECRET);

describe('POST /api/checkin', () => {
  let server;
  let baseUrl;
  let repository;

  beforeEach(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    repository?.close();
    repository = createSqliteRepository();
    server = createTicketingServer({ repository, authSecret: AUTH_SECRET });
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    repository?.close();
    if (TICKET_SECRET === undefined) delete process.env.TICKET_SECRET;
    else process.env.TICKET_SECRET = TICKET_SECRET;
  });

  async function call(body, { role = 'staff', auth = true } = {}) {
    const headers = { 'content-type': 'application/json' };
    if (auth) headers.authorization = `Bearer ${userToken(`user-${role}`, role)}`;
    const response = await fetch(`${baseUrl}/api/checkin`, {
      method: 'POST', headers, body: JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  }

  async function createEvent(title = 'Concert') {
    const eventResponse = await fetch(`${baseUrl}/api/events`, {
      method: 'POST',
      headers: { authorization: `Bearer ${userToken('organizer-1', 'organizer')}`, 'content-type': 'application/json' },
      body: JSON.stringify({ title, city: 'Lagos', startsAt: '2027-12-01T18:00:00Z' }),
    });
    assert.equal(eventResponse.status, 201);
    const event = await eventResponse.json();
    const tierResponse = await fetch(`${baseUrl}/api/events/${event.id}/tiers`, {
      method: 'POST',
      headers: { authorization: `Bearer ${userToken('organizer-1', 'organizer')}`, 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'General', priceCents: 100, capacity: 30 }),
    });
    assert.equal(tierResponse.status, 201);
    await fetch(`${baseUrl}/api/events/${event.id}/publish`, {
      method: 'POST', headers: { authorization: `Bearer ${userToken('organizer-1', 'organizer')}` },
    });
    return { ...event, tier: await tierResponse.json() };
  }

  async function createBooking({ status = 'paid', event } = {}) {
    const selectedEvent = event ?? await createEvent();
    const bookingResponse = await fetch(`${baseUrl}/api/bookings`, {
      method: 'POST',
      headers: { authorization: `Bearer ${userToken('attendee-1', 'attendee')}`, 'content-type': 'application/json' },
      body: JSON.stringify({ tierId: selectedEvent.tier.id, quantity: 1 }),
    });
    assert.equal(bookingResponse.status, 201);
    const booking = await bookingResponse.json();
    if (status === 'paid') {
      const paymentResponse = await fetch(`${baseUrl}/api/bookings/${booking.reference}/pay`, {
        method: 'POST',
        headers: { authorization: `Bearer ${userToken('attendee-1', 'attendee')}`, 'content-type': 'application/json' },
        body: JSON.stringify({ paymentToken: 'tok_success' }),
      });
      assert.equal(paymentResponse.status, 200);
    }
    return { event: selectedEvent, booking, ticketToken: signTicketToken(booking.reference) };
  }

  it('rejects an edited ticket token as INVALID_TICKET', async () => {
    const event = await createEvent();
    const { ticketToken } = await createBooking({ event });
    const [, signature] = ticketToken.split('.');
    const editedPayload = Buffer.from(JSON.stringify({ reference: 'FORGED1', iat: Math.floor(Date.now() / 1000) })).toString('base64url');
    const result = await call({ eventId: event.id, ticketToken: `${editedPayload}.${signature}` });
    assert.equal(result.status, 400);
    assert.equal(result.body.error.code, 'INVALID_TICKET');
  });

  it('rejects a made-up ticket code as INVALID_TICKET', async () => {
    const event = await createEvent();
    const result = await call({ eventId: event.id, ticketToken: 'made.up.code' });
    assert.equal(result.status, 400);
    assert.equal(result.body.error.code, 'INVALID_TICKET');
  });

  it('rejects a cancelled booking', async () => {
    const { event, booking, ticketToken } = await createBooking({ status: 'pending' });
    await fetch(`${baseUrl}/api/bookings/${booking.reference}/cancel`, {
      method: 'POST', headers: { authorization: `Bearer ${userToken('attendee-1', 'attendee')}` },
    });
    const result = await call({ eventId: event.id, ticketToken });
    assert.equal(result.status, 409);
    assert.equal(result.body.error.code, 'INVALID_STATE');
  });

  it('requires staff authentication and the staff role', async () => {
    const { event, ticketToken } = await createBooking();
    assert.equal((await call({ eventId: event.id, ticketToken }, { auth: false })).body.error.code, 'UNAUTHENTICATED');
    const attendee = await call({ eventId: event.id, ticketToken }, { role: 'attendee' });
    assert.equal(attendee.status, 403);
    assert.equal(attendee.body.error.code, 'FORBIDDEN');
  });

  it('rejects a ticket for a different event', async () => {
    const { ticketToken } = await createBooking();
    const otherEvent = await createEvent('Different concert');
    const result = await call({ eventId: otherEvent.id, ticketToken });
    assert.equal(result.status, 400);
    assert.equal(result.body.error.code, 'INVALID_TICKET');
  });

  it('reports when the ticket was first used on a duplicate scan', async () => {
    const { event, ticketToken } = await createBooking();
    const firstUse = await call({ eventId: event.id, ticketToken });
    assert.equal(firstUse.status, 200);
    const duplicate = await call({ eventId: event.id, ticketToken });
    assert.equal(duplicate.status, 409);
    assert.equal(duplicate.body.error.code, 'DUPLICATE_SCAN');
    assert.ok(duplicate.body.error.message.includes(firstUse.body.checkedInAt));
  });

  it('admits exactly one of 20 simultaneous scans', async () => {
    const { event, ticketToken } = await createBooking();
    const results = await Promise.all(
      Array.from({ length: 20 }, () => call({ eventId: event.id, ticketToken })),
    );
    assert.equal(results.filter((result) => result.status === 200).length, 1);
    assert.equal(results.filter((result) => result.body.error?.code === 'DUPLICATE_SCAN').length, 19);
  });
});
