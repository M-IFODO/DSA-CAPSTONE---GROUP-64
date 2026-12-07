// Build 4: a repository that keeps everything in memory.
// It only reads and writes. Every rule lives in the services.
// Build 5 adds src/repositories/sqlite.js with the same async methods. The
// server uses SQLite; this one stays for fast tests and comparison.
//
// Records are copied in and out, so a caller can never change stored data by
// editing an object it was handed. That is how a real database behaves too.

const copy = (record) => (record === undefined ? undefined : structuredClone(record));

export function createMemoryRepository() {
  const users = new Map(); // userId -> user
  const events = new Map(); // eventId -> event
  const tiers = new Map(); // tierId -> tier
  const bookings = new Map(); // reference -> booking  (O(1) lookup by reference)
  const waitlistEntries = new Map();
  const waitlistOffers = new Map();

  return {
    async insertUser(user) {
      if ([...users.values()].some((existing) => existing.email === user.email)) {
        throw new Error('UNIQUE constraint failed: users.email');
      }
      users.set(user.id, copy(user));
      return copy(user);
    },
    async findUserByEmail(email) {
      return copy([...users.values()].find((user) => user.email === email));
    },
    async findUserById(id) {
      return copy(users.get(id));
    },

    async insertEvent(event) {
      events.set(event.id, copy(event));
      return copy(event);
    },
    async findEvent(id) {
      return copy(events.get(id));
    },
    async updateEvent(event) {
      events.set(event.id, copy(event));
      return copy(event);
    },
    async listEvents() {
      return [...events.values()].map(copy);
    },
    async listEventsByOrganizer(organizerId) {
      return [...events.values()].filter((event) => event.organizerId === organizerId).map(copy);
    },

    async insertTier(tier) {
      tiers.set(tier.id, copy(tier));
      return copy(tier);
    },
    async findTier(id) {
      return copy(tiers.get(id));
    },
    async updateTier(tier) {
      tiers.set(tier.id, copy(tier));
      return copy(tier);
    },
    async listTiersForEvent(eventId) {
      return [...tiers.values()].filter((tier) => tier.eventId === eventId).map(copy);
    },

    // The same contract as sqlite.js: check and take the seats in one step.
    // There is no `await` between the check and the change, and JavaScript
    // runs one piece of code at a time, so no other request can get in between.
    async reserveSeats(tierId, quantity) {
      const tier = tiers.get(tierId);
      if (!tier || tier.sold + quantity > tier.capacity) return false;
      tier.sold += quantity;
      return true;
    },
    async releaseSeats(tierId, quantity) {
      const tier = tiers.get(tierId);
      if (!tier || tier.sold < quantity) return false;
      tier.sold -= quantity;
      return true;
    },

    async insertBooking(booking) {
      bookings.set(booking.reference, copy(booking));
      return copy(booking);
    },
    async findBookingByReference(reference) {
      return copy(bookings.get(reference));
    },
    async listBookingsForUser(userId) {
      // Newest first, the same order as sqlite.js.
      return [...bookings.values()].filter((booking) => booking.userId === userId).reverse().map(copy);
    },
    async updateBooking(booking) {
      bookings.set(booking.reference, copy(booking));
      return copy(booking);
    },
    async checkInBooking(reference, eventId, checkedInAt) {
      const booking = bookings.get(reference);
      if (!booking || booking.eventId !== eventId || booking.status !== 'paid') return false;
      booking.status = 'checked_in';
      booking.checkedInAt = checkedInAt;
      return true;
    },
    async compareAndSetBookingStatus(reference, expectedStatus, booking) {
      const current = bookings.get(reference);
      if (!current || current.status !== expectedStatus) return false;
      bookings.set(reference, copy(booking));
      return true;
    },
    async compareAndSetAndReleaseBookingSeats({ bookingId, expectedStatus, nextStatus, cancelledAt }) {
      const booking = [...bookings.values()].find((item) => item.id === bookingId);
      if (!booking || booking.status !== expectedStatus) return null;
      const tier = tiers.get(booking.tierId);
      if (!tier || tier.sold < booking.quantity) return null;
      booking.status = nextStatus;
      booking.cancelledAt = cancelledAt;
      tier.sold -= booking.quantity;
      return { tierId: booking.tierId, quantity: booking.quantity };
    },
    async findExpiredPendingBookings(cutoff) {
      return [...bookings.values()].filter((item) => item.status === 'pending' && item.createdAt <= cutoff).map(({ id }) => ({ id }));
    },
    async tierHasAvailableSeats(tierId) { const tier=tiers.get(tierId); return Boolean(tier && tier.sold < tier.capacity); },
    async isOnWaitlist(tierId, attendeeId) { return [...waitlistEntries.values()].some((item)=>item.tierId===tierId&&item.attendeeId===attendeeId); },
    async addWaitlistEntry(entry) { waitlistEntries.set(entry.id,copy(entry)); return copy(entry); },
    async findNextWaitlistEntry(tierId) { return copy([...waitlistEntries.values()].filter((item)=>item.tierId===tierId).sort((a,b)=>a.createdAt.localeCompare(b.createdAt))[0]); },
    async removeWaitlistEntry(id) { waitlistEntries.delete(id); },
    async createWaitlistOffer(offer) {
      const tier=tiers.get(offer.tierId);
      if(!tier || tier.capacity-tier.sold<offer.quantity) return null;
      tier.sold+=offer.quantity; waitlistOffers.set(offer.id,{...copy(offer),status:'pending'}); return copy(waitlistOffers.get(offer.id));
    },
    async findWaitlistOffer(id) { return copy(waitlistOffers.get(id)); },
    async listActiveWaitlistOffers(attendeeId) { return [...waitlistOffers.values()].filter((o)=>o.attendeeId===attendeeId&&o.status==='pending').map(copy); },
    async findExpiredWaitlistOffers(now) { return [...waitlistOffers.values()].filter((o)=>o.status==='pending'&&o.expiresAt<=now).map(copy); },
    async acceptWaitlistOffer({offerId,attendeeId,now,bookingId,reference}) {
      const offer=waitlistOffers.get(offerId);
      if(!offer||offer.status!=='pending'||offer.attendeeId!==attendeeId||offer.expiresAt<=now)return null;
      const tier=tiers.get(offer.tierId); const event=events.get(tier.eventId);
      const booking={id:bookingId,reference,userId:attendeeId,eventId:event.id,tierId:tier.id,quantity:offer.quantity,amountCents:tier.priceCents*offer.quantity,status:'pending',createdAt:now};
      waitlistOffers.set(offerId,{...offer,status:'accepted'}); bookings.set(reference,copy(booking)); return copy(booking);
    },
    async expireWaitlistOffer(id,now) {
      const offer=waitlistOffers.get(id);
      if(!offer||offer.status!=='pending'||offer.expiresAt>now)return null;
      offer.status='expired'; const tier=tiers.get(offer.tierId); tier.sold-=offer.quantity;
      return {tierId:offer.tierId,quantity:offer.quantity};
    },

    close() {},
  };
}
