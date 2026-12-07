import { assertTransition } from '../domain/bookingStateMachine.js';
import { DomainError } from '../domain/errors.js';
import { verifyTicketToken } from '../lib/ticketToken.js';

const invalidTicket = () => new DomainError('INVALID_TICKET', 'Ticket code is invalid');

export function createCheckinService({ repository, now = () => new Date() }) {
  async function readTicketAfterFailedUpdate(reference, eventId) {
    const booking = await repository.findBookingByReference(reference);
    if (!booking || booking.eventId !== eventId) throw invalidTicket();
    return booking;
  }

  function duplicateScan(booking) {
    return new DomainError(
      'DUPLICATE_SCAN',
      `Ticket was first checked in at ${booking.checkedInAt ?? 'an unknown time'}`,
      { checkedInAt: booking.checkedInAt ?? null },
    );
  }

  function rejectState(booking) {
    if (booking.status === 'checked_in') throw duplicateScan(booking);
    if (booking.status !== 'paid') {
      throw new DomainError('INVALID_STATE', `A ${booking.status} booking cannot be checked in`);
    }
    assertTransition(booking.status, 'checked_in');
  }

  return {
    async scan({ eventId, ticketToken }) {
      const claims = verifyTicketToken(ticketToken, { now: () => now().getTime() });
      if (!claims) throw invalidTicket();

      // Validate the only allowed transition before asking the database to
      // claim the paid booking. The row update itself decides who is admitted.
      assertTransition('paid', 'checked_in');

      const checkedInAt = now().toISOString();
      if (await repository.checkInBooking(claims.reference, eventId, checkedInAt)) {
        return { reference: claims.reference, eventId, status: 'checked_in', checkedInAt };
      }

      // A zero-row update means this code was not for this event or the booking
      // was no longer paid. Read only now to explain the rejected scan.
      const current = await readTicketAfterFailedUpdate(claims.reference, eventId);
      rejectState(current);
      throw new DomainError('INVALID_STATE', 'This booking changed before check-in');
    },
  };
}
