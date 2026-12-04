import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DomainError } from '../src/domain/errors.js';
import {
  addTier,
  bookTickets,
  createEvent,
  createStore,
  listEventSummaries,
  publishEvent,
  unpublishEvent,
} from '../src/domain/inventory.js';

const codeIs = (code) => (error) =>
  error instanceof DomainError && error.code === code;

function createDraft(store, overrides = {}) {
  return createEvent(store, {
    title: 'Lagos Tech Meetup',
    city: 'Lagos',
    venue: 'Civic Hall',
    startsAt: '2026-12-05T17:00:00Z',
    ...overrides,
  });
}

describe('events, tiers, publishing, and booking', () => {
  it('creates a draft with a new id and keeps it out of public summaries', () => {
    const store = createStore();
    const first = createDraft(store);
    const second = createDraft(store, { title: 'Another event' });
    assert.notEqual(first.id, second.id);
    assert.equal(first.status, 'draft');
    assert.deepEqual(listEventSummaries(store), []);
  });

  it('rejects missing event fields and invalid dates without saving an event', () => {
    const store = createStore();
    for (const input of [
      { city: 'Lagos', venue: 'Hall', startsAt: '2026-12-05' },
      { title: 'Event', venue: 'Hall', startsAt: '2026-12-05' },
      { title: 'Event', city: 'Lagos', venue: 'Hall', startsAt: '2026-02-30' },
    ]) {
      assert.throws(() => createEvent(store, input), codeIs('VALIDATION'));
    }
    assert.equal(store.events.size, 0);
  });

  it('adds a tier with zero sold and reports its seats and cheapest price', () => {
    const store = createStore();
    const event = createDraft(store);
    const tier = addTier(store, event.id, {
      name: 'General',
      priceCents: 500000,
      capacity: 100,
    });
    const [summary] = listEventSummaries(store, { publishedOnly: false });
    assert.equal(tier.sold, 0);
    assert.equal(summary.tierCount, 1);
    assert.equal(summary.minPriceCents, 500000);
    assert.equal(summary.seatsLeft, 100);
  });

  it('validates tier prices and capacity and reports missing events', () => {
    const store = createStore();
    const event = createDraft(store);
    assert.throws(
      () => addTier(store, event.id, { name: 'General', priceCents: 12.5, capacity: 10 }),
      codeIs('VALIDATION'),
    );
    assert.throws(
      () => addTier(store, event.id, { name: 'General', priceCents: 100, capacity: 0 }),
      codeIs('VALIDATION'),
    );
    assert.throws(
      () => addTier(store, 'missing', { name: 'General', priceCents: 100, capacity: 1 }),
      codeIs('NOT_FOUND'),
    );
    assert.equal(store.tiers.size, 0);
  });

  it('publishes tiered events and unpublishes them from public summaries', () => {
    const store = createStore();
    const event = createDraft(store);
    addTier(store, event.id, { name: 'General', priceCents: 500, capacity: 10 });
    assert.equal(publishEvent(store, event.id).status, 'published');
    assert.deepEqual(listEventSummaries(store).map((summary) => summary.id), [event.id]);
    assert.equal(unpublishEvent(store, event.id).status, 'draft');
    assert.deepEqual(listEventSummaries(store), []);
  });

  it('rejects publishing an event without tiers using INVALID_STATE', () => {
    const store = createStore();
    const event = createDraft(store);
    assert.throws(() => publishEvent(store, event.id), codeIs('INVALID_STATE'));
    assert.equal(event.status, 'draft');
  });

  it('books available tickets for a published event and reports the remaining seats', () => {
    const store = createStore();
    const event = createDraft(store);
    const tier = addTier(store, event.id, { name: 'General', priceCents: 500, capacity: 3 });
    publishEvent(store, event.id);
    const booking = bookTickets(store, tier.id, { attendeeId: 'attendee-1', quantity: 2 });
    assert.equal(booking.status, 'pending');
    assert.equal(booking.quantity, 2);
    assert.equal(booking.amountCents, 1000);
    assert.equal(tier.sold, 2);
    assert.equal(listEventSummaries(store)[0].seatsLeft, 1);
  });

  it('rejects invalid quantities and sold-out bookings without changing inventory', () => {
    const store = createStore();
    const event = createDraft(store);
    const tier = addTier(store, event.id, { name: 'General', priceCents: 500, capacity: 1 });
    publishEvent(store, event.id);
    for (const quantity of [0, -1, 1.5, 11]) {
      assert.throws(
        () => bookTickets(store, tier.id, { attendeeId: 'attendee-1', quantity }),
        codeIs('VALIDATION'),
      );
    }
    assert.equal(tier.sold, 0);
    assert.throws(
      () => bookTickets(store, tier.id, { attendeeId: 'attendee-1', quantity: 2 }),
      codeIs('SOLD_OUT'),
    );
    assert.equal(tier.sold, 0);
    assert.equal(store.bookings.size, 0);
  });
});
