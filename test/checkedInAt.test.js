import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryRepository } from '../src/repositories/memory.js';
import { createSqliteRepository } from '../src/repositories/sqlite.js';

const repositories = [
  ['memory', () => createMemoryRepository()],
  ['sqlite', () => createSqliteRepository()],
];

for (const [name, makeRepository] of repositories) {
  describe(`${name} checkedInAt`, () => {
    it('stores and reads a nullable check-in time', async () => {
      const repository = makeRepository();
      await repository.insertUser({ id: 'attendee-1', name: 'A', email: 'a@example.com', role: 'attendee', passwordHash: null });
      await repository.insertEvent({ id: 'event-1', organizerId: 'organizer-1', title: 'Event', city: 'Lagos', venue: '', startsAt: '2027-01-01T12:00:00Z', status: 'published' });
      await repository.insertTier({ id: 'tier-1', eventId: 'event-1', name: 'General', priceCents: 100, capacity: 2, sold: 1 });
      const booking = {
        id: 'booking-1', reference: 'ABC123', userId: 'attendee-1', eventId: 'event-1', tierId: 'tier-1',
        quantity: 1, amountCents: 100, status: 'paid', createdAt: '2026-12-07T12:00:00Z',
      };
      await repository.insertBooking(booking);
      assert.equal((await repository.findBookingByReference(booking.reference)).checkedInAt, undefined);

      const checkedInAt = '2026-12-07T12:30:00Z';
      await repository.updateBooking({ ...booking, status: 'checked_in', checkedInAt });
      assert.equal((await repository.findBookingByReference(booking.reference)).checkedInAt, checkedInAt);
      repository.close();
    });
  });
}
