import { DomainError } from '../domain/errors.js';
import { newId, referenceCode } from '../domain/ids.js';

const fail = (code, message) => { throw new DomainError(code, message); };

export function createWaitlistService({ repository, clock, offerDurationMs = 15 * 60 * 1000 }) {
  if (!Number.isSafeInteger(offerDurationMs) || offerDurationMs < 1) throw new TypeError('offerDurationMs must be positive');
  return {
    async listMine(attendeeId) { return repository.listActiveWaitlistOffers(attendeeId); },
    async join({ tierId, attendeeId }) {
      if (typeof tierId !== 'string' || !tierId || typeof attendeeId !== 'string' || !attendeeId) fail('VALIDATION', 'tierId and attendeeId are required');
      if (await repository.tierHasAvailableSeats(tierId)) fail('NOT_SOLD_OUT', 'This ticket tier still has seats');
      if (await repository.isOnWaitlist(tierId, attendeeId)) fail('ALREADY_ON_WAITLIST', 'You are already on this waitlist');
      try { return await repository.addWaitlistEntry({ id: newId(), tierId, attendeeId, createdAt: clock.now().toISOString() }); }
      catch (error) {
        if (/UNIQUE constraint|already exists/i.test(error.message)) fail('ALREADY_ON_WAITLIST', 'You are already on this waitlist');
        throw error;
      }
    },
    async offerFreedSeats({ tierId, quantity }) {
      let created = [];
      while (quantity > 0) {
        const person = await repository.findNextWaitlistEntry(tierId);
        if (!person) break;
        const offer = await repository.createWaitlistOffer({
          id: newId(), tierId, attendeeId: person.attendeeId, quantity,
          expiresAt: new Date(clock.now().getTime() + offerDurationMs).toISOString(),
        });
        if (!offer) break;
        await repository.removeWaitlistEntry(person.id);
        created.push(offer);
        break; // One offer holds the freed quantity; remaining waiters stay queued.
      }
      return created;
    },
    async accept({ offerId, attendeeId }) {
      const offer = await repository.findWaitlistOffer(offerId);
      if (!offer || offer.attendeeId !== attendeeId) fail('NOT_FOUND', 'Waitlist offer not found');
      if (Date.parse(offer.expiresAt) <= clock.now().getTime()) fail('OFFER_EXPIRED', 'This waitlist offer has expired');
      const booking = await repository.acceptWaitlistOffer({ offerId, attendeeId, now: clock.now().toISOString(), bookingId: newId(), reference: referenceCode() });
      if (!booking) fail('OFFER_EXPIRED', 'This waitlist offer has expired');
      return booking;
    },
    async passExpiredOffers() {
      const expired = await repository.findExpiredWaitlistOffers(clock.now().toISOString());
      const result = [];
      for (const offer of expired) {
        const freed = await repository.expireWaitlistOffer(offer.id, clock.now().toISOString());
        if (freed) result.push(...await this.offerFreedSeats(freed));
      }
      return result;
    },
  };
}
