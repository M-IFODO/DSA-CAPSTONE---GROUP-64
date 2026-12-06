import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DomainError } from '../src/domain/errors.js';
import {
  addTier,
  bookTickets,
  cancelBooking,
  createEvent,
  createStore,
  findBookingByReference,
  getAvailability,
  joinWaitlist,
  offerNextOnWaitlist,
  listEventSummaries,
  publishEvent,
  seatsLeft,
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

describe('booking cancellation, availability, and waitlists', () => {
  function publishedInventory(capacity = 3) {
    const store = createStore();
    const event = createDraft(store);
    const tier = addTier(store, event.id, {
      name: 'General',
      priceCents: 2500,
      capacity,
    });
    publishEvent(store, event.id);
    return { store, event, tier };
  }

  it('does not mutate inventory when a booking exceeds available seats', () => {
    const { store, tier } = publishedInventory();
    const before = {
      sold: tier.sold,
      bookings: store.bookings.size,
      references: store.bookingsByReference.size,
    };
    assert.throws(
      () => bookTickets(store, tier.id, 'user-1', 4),
      (error) => error instanceof DomainError
        && error.code === 'SOLD_OUT'
        && error.details.seatsLeft === 3,
    );
    assert.deepEqual({
      sold: tier.sold,
      bookings: store.bookings.size,
      references: store.bookingsByReference.size,
    }, before);
  });

  it('books exactly the remaining seats and reports per-tier availability', () => {
    const { store, event, tier } = publishedInventory(2);
    const booking = bookTickets(store, tier.id, 'user-1', 2);
    assert.equal(seatsLeft(store, tier.id), 0);
    assert.deepEqual(getAvailability(store, event.id), [{
      tierId: tier.id,
      name: 'General',
      capacity: 2,
      sold: 2,
      seatsLeft: 0,
      soldOut: true,
    }]);
    assert.equal(findBookingByReference(store, booking.reference), booking);
  });

  it('cancels once, rejects a second cancellation, and preserves inventory', () => {
    const { store, tier } = publishedInventory();
    const booking = bookTickets(store, tier.id, 'user-1', 2);
    cancelBooking(store, booking.reference);
    assert.equal(tier.sold, 0);
    assert.throws(
      () => cancelBooking(store, booking.reference),
      codeIs('INVALID_STATE'),
    );
    assert.equal(tier.sold, 0);
  });

  it('rejects unknown booking references', () => {
    const { store } = publishedInventory();
    assert.equal(findBookingByReference(store, 'missing'), undefined);
    assert.throws(() => cancelBooking(store, 'missing'), codeIs('NOT_FOUND'));
  });

  it('allows waitlist joining only when the requested quantity cannot be booked', () => {
    const { store, tier } = publishedInventory(2);
    assert.throws(
      () => joinWaitlist(store, tier.id, 'user-1', 1),
      codeIs('NOT_SOLD_OUT'),
    );
    const booking = bookTickets(store, tier.id, 'user-2', 2);
    joinWaitlist(store, tier.id, 'user-1', 2);
    joinWaitlist(store, tier.id, 'user-3', 1);
    assert.equal(offerNextOnWaitlist(store, tier.id), undefined);
    cancelBooking(store, booking.reference);
    assert.equal(offerNextOnWaitlist(store, tier.id).userId, 'user-1');
    assert.equal(offerNextOnWaitlist(store, tier.id).userId, 'user-3');
  });

  it('does not book a draft event', () => {
    const store = createStore();
    const event = createDraft(store);
    const tier = addTier(store, event.id, { name: 'General', priceCents: 100, capacity: 1 });
    assert.throws(
      () => bookTickets(store, tier.id, 'user-1', 1),
      codeIs('INVALID_STATE'),
    );
    assert.equal(tier.sold, 0);
    assert.equal(store.bookings.size, 0);
  });
});
