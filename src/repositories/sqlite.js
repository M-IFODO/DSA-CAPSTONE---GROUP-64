// Build 5: the same repository as memory.js, stored in SQLite.
// It only reads and writes. Every rule lives in the services (and the
// constraints in src/db/schema.sql).
//
// Every query uses ? placeholders, so a value can never be read as SQL.
// The statements are prepared once, when the repository is created.

import { openDatabase } from '../db/connection.js';

// Rows use snake_case columns; the rest of the app uses camelCase objects.
// Empty optional columns (NULL) are left out, the same as in memory.js.
function withoutNulls(record) {
  return Object.fromEntries(Object.entries(record).filter(([, value]) => value !== null));
}

const toUser = (row) =>
  row && {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    passwordHash: row.password_hash,
  };

const toEvent = (row) =>
  row && {
    id: row.id,
    organizerId: row.organizer_id,
    title: row.title,
    city: row.city,
    venue: row.venue,
    startsAt: row.starts_at,
    status: row.status,
  };

const toTier = (row) =>
  row && {
    id: row.id,
    eventId: row.event_id,
    name: row.name,
    priceCents: row.price_cents,
    capacity: row.capacity,
    sold: row.sold,
  };

const toBooking = (row) =>
  row &&
  withoutNulls({
    id: row.id,
    reference: row.reference,
    userId: row.user_id,
    eventId: row.event_id,
    tierId: row.tier_id,
    quantity: row.quantity,
    amountCents: row.amount_cents,
    status: row.status,
    chargeId: row.charge_id,
    createdAt: row.created_at,
    paidAt: row.paid_at,
    cancelledAt: row.cancelled_at,
    checkedInAt: row.checked_in_at,
  });

export function createSqliteRepository({ path, db = openDatabase(path) } = {}) {
  const sql = {
    ensureUser: db.prepare('INSERT OR IGNORE INTO users (id) VALUES (?)'),
    insertUser: db.prepare(
      'INSERT INTO users (id, name, email, role, password_hash) VALUES (?, ?, ?, ?, ?)',
    ),
    findUserByEmail: db.prepare('SELECT * FROM users WHERE email = ?'),
    findUserById: db.prepare('SELECT * FROM users WHERE id = ?'),

    insertEvent: db.prepare(
      `INSERT INTO events (id, organizer_id, title, city, venue, starts_at, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ),
    findEvent: db.prepare('SELECT * FROM events WHERE id = ?'),
    updateEvent: db.prepare(
      `UPDATE events SET title = ?, city = ?, venue = ?, starts_at = ?, status = ?
       WHERE id = ?`,
    ),
    listEvents: db.prepare('SELECT * FROM events ORDER BY rowid'),
    listEventsByOrganizer: db.prepare('SELECT * FROM events WHERE organizer_id = ? ORDER BY rowid'),

    insertTier: db.prepare(
      `INSERT INTO ticket_tiers (id, event_id, name, price_cents, capacity, sold)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ),
    findTier: db.prepare('SELECT * FROM ticket_tiers WHERE id = ?'),
    updateTier: db.prepare(
      'UPDATE ticket_tiers SET name = ?, price_cents = ?, capacity = ?, sold = ? WHERE id = ?',
    ),
    listTiersForEvent: db.prepare('SELECT * FROM ticket_tiers WHERE event_id = ? ORDER BY rowid'),

    // THE OVERSELLING FIX. Checking for room and taking the seats happen in one
    // statement, so SQLite does both or neither. If two requests race for the
    // last seat, the second one finds `sold + ? <= capacity` is false and
    // changes no row.
    reserveSeats: db.prepare(
      'UPDATE ticket_tiers SET sold = sold + ? WHERE id = ? AND sold + ? <= capacity',
    ),
    releaseSeats: db.prepare('UPDATE ticket_tiers SET sold = sold - ? WHERE id = ? AND sold >= ?'),

    insertBooking: db.prepare(
      `INSERT INTO bookings (id, reference, user_id, event_id, tier_id, quantity, amount_cents,
                             status, charge_id, created_at, paid_at, cancelled_at, checked_in_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ),
    findBookingByReference: db.prepare('SELECT * FROM bookings WHERE reference = ?'),
    listBookingsForUser: db.prepare('SELECT * FROM bookings WHERE user_id = ? ORDER BY created_at DESC, rowid DESC'),
    updateBooking: db.prepare(
      `UPDATE bookings SET status = ?, charge_id = ?, paid_at = ?, cancelled_at = ?, checked_in_at = ?
       WHERE reference = ?`,
    ),
    checkInBooking: db.prepare(
      "UPDATE bookings SET status = 'checked_in', checked_in_at = ? WHERE reference = ? AND event_id = ? AND status = 'paid'",
    ),
    compareAndSetBookingStatus: db.prepare(
      `UPDATE bookings SET status = ?, charge_id = ?, paid_at = ?, cancelled_at = ?, checked_in_at = ?
       WHERE reference = ? AND status = ?`,
    ),
    bookingById: db.prepare('SELECT * FROM bookings WHERE id = ?'),
    expiredPending: db.prepare("SELECT id FROM bookings WHERE status = 'pending' AND created_at <= ?"),
    tierAvailable: db.prepare('SELECT capacity > sold AS available FROM ticket_tiers WHERE id = ?'),
    waitlistDuplicate: db.prepare('SELECT 1 FROM waitlist_entries WHERE tier_id = ? AND attendee_id = ?'),
    waitlistInsert: db.prepare('INSERT INTO waitlist_entries(id,tier_id,attendee_id,created_at) VALUES(?,?,?,?)'),
    waitlistNext: db.prepare('SELECT id,tier_id,attendee_id,created_at FROM waitlist_entries WHERE tier_id=? ORDER BY created_at,rowid LIMIT 1'),
    waitlistDelete: db.prepare('DELETE FROM waitlist_entries WHERE id=?'),
    offerInsert: db.prepare("INSERT INTO waitlist_offers(id,tier_id,attendee_id,quantity,expires_at,status) VALUES(?,?,?,?,?,'pending')"),
    offerById: db.prepare('SELECT * FROM waitlist_offers WHERE id=?'),
    offerExpired: db.prepare("SELECT * FROM waitlist_offers WHERE status='pending' AND expires_at<=?"),
    attendeeOffers: db.prepare("SELECT * FROM waitlist_offers WHERE attendee_id=? AND status='pending' ORDER BY expires_at"),
  };

  const findEvent = (id) => toEvent(sql.findEvent.get(id));
  const findTier = (id) => toTier(sql.findTier.get(id));
  const findBooking = (reference) => toBooking(sql.findBookingByReference.get(reference));

  return {
    async insertUser(user) {
      sql.insertUser.run(user.id, user.name, user.email, user.role, user.passwordHash);
      return toUser(sql.findUserById.get(user.id));
    },
    async findUserByEmail(email) {
      return toUser(sql.findUserByEmail.get(email));
    },
    async findUserById(id) {
      return toUser(sql.findUserById.get(id));
    },

    async insertEvent(event) {
      sql.ensureUser.run(event.organizerId);
      sql.insertEvent.run(
        event.id,
        event.organizerId,
        event.title,
        event.city,
        event.venue,
        event.startsAt,
        event.status,
      );
      return findEvent(event.id);
    },
    async findEvent(id) {
      return findEvent(id);
    },
    async updateEvent(event) {
      sql.updateEvent.run(event.title, event.city, event.venue, event.startsAt, event.status, event.id);
      return findEvent(event.id);
    },
    async listEvents() {
      return sql.listEvents.all().map(toEvent);
    },
    async listEventsByOrganizer(organizerId) {
      return sql.listEventsByOrganizer.all(organizerId).map(toEvent);
    },

    async insertTier(tier) {
      sql.insertTier.run(tier.id, tier.eventId, tier.name, tier.priceCents, tier.capacity, tier.sold);
      return findTier(tier.id);
    },
    async findTier(id) {
      return findTier(id);
    },
    async updateTier(tier) {
      sql.updateTier.run(tier.name, tier.priceCents, tier.capacity, tier.sold, tier.id);
      return findTier(tier.id);
    },
    async listTiersForEvent(eventId) {
      return sql.listTiersForEvent.all(eventId).map(toTier);
    },

    // true if the seats were taken, false if there was not enough room.
    async reserveSeats(tierId, quantity) {
      return sql.reserveSeats.run(quantity, tierId, quantity).changes === 1;
    },
    // true if the seats were given back.
    async releaseSeats(tierId, quantity) {
      return sql.releaseSeats.run(quantity, tierId, quantity).changes === 1;
    },

    async insertBooking(booking) {
      sql.ensureUser.run(booking.userId);
      sql.insertBooking.run(
        booking.id,
        booking.reference,
        booking.userId,
        booking.eventId,
        booking.tierId,
        booking.quantity,
        booking.amountCents,
        booking.status,
        booking.chargeId ?? null,
        booking.createdAt,
        booking.paidAt ?? null,
        booking.cancelledAt ?? null,
        booking.checkedInAt ?? null,
      );
      return findBooking(booking.reference);
    },
    async findBookingByReference(reference) {
      return findBooking(reference);
    },
    async listBookingsForUser(userId) {
      return sql.listBookingsForUser.all(userId).map(toBooking);
    },
    async updateBooking(booking) {
      sql.updateBooking.run(
        booking.status,
        booking.chargeId ?? null,
        booking.paidAt ?? null,
        booking.cancelledAt ?? null,
        booking.checkedInAt ?? null,
        booking.reference,
      );
      return findBooking(booking.reference);
    },
    async checkInBooking(reference, eventId, checkedInAt) {
      return sql.checkInBooking.run(checkedInAt, reference, eventId).changes === 1;
    },
    async compareAndSetBookingStatus(reference, expectedStatus, booking) {
      const result = sql.compareAndSetBookingStatus.run(
        booking.status,
        booking.chargeId ?? null,
        booking.paidAt ?? null,
        booking.cancelledAt ?? null,
        booking.checkedInAt ?? null,
        reference,
        expectedStatus,
      );
      return result.changes === 1;
    },
    async compareAndSetAndReleaseBookingSeats({bookingId,expectedStatus,nextStatus,cancelledAt}) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const row=sql.bookingById.get(bookingId);
        if(!row||sql.compareAndSetBookingStatus.run(nextStatus,row.charge_id,row.paid_at,cancelledAt,row.checked_in_at,row.reference,expectedStatus).changes!==1){db.exec('ROLLBACK');return null;}
        if(sql.releaseSeats.run(row.quantity,row.tier_id,row.quantity).changes!==1)throw new Error('Seat release failed');
        db.exec('COMMIT'); return {tierId:row.tier_id,quantity:row.quantity};
      } catch(error){db.exec('ROLLBACK');throw error;}
    },
    async findExpiredPendingBookings(cutoff){return sql.expiredPending.all(cutoff).map(({id})=>({id}));},
    async tierHasAvailableSeats(tierId){return Boolean(sql.tierAvailable.get(tierId)?.available);},
    async isOnWaitlist(tierId,attendeeId){return Boolean(sql.waitlistDuplicate.get(tierId,attendeeId));},
    async addWaitlistEntry(entry){sql.ensureUser.run(entry.attendeeId);sql.waitlistInsert.run(entry.id,entry.tierId,entry.attendeeId,entry.createdAt);return entry;},
    async findNextWaitlistEntry(tierId){const row=sql.waitlistNext.get(tierId);return row&&{id:row.id,tierId:row.tier_id,attendeeId:row.attendee_id,createdAt:row.created_at};},
    async removeWaitlistEntry(id){sql.waitlistDelete.run(id);},
    async createWaitlistOffer(offer){
      db.exec('BEGIN IMMEDIATE');try{
        if(sql.reserveSeats.run(offer.quantity,offer.tierId,offer.quantity).changes!==1){db.exec('ROLLBACK');return null;}
        sql.offerInsert.run(offer.id,offer.tierId,offer.attendeeId,offer.quantity,offer.expiresAt);
        db.exec('COMMIT');return {...offer,status:'pending'};
      }catch(error){db.exec('ROLLBACK');throw error;}
    },
    async findWaitlistOffer(id){const row=sql.offerById.get(id);return row&&{id:row.id,tierId:row.tier_id,attendeeId:row.attendee_id,quantity:row.quantity,expiresAt:row.expires_at,status:row.status};},
    async listActiveWaitlistOffers(attendeeId){return sql.attendeeOffers.all(attendeeId).map(row=>({id:row.id,tierId:row.tier_id,attendeeId:row.attendee_id,quantity:row.quantity,expiresAt:row.expires_at,status:row.status}));},
    async findExpiredWaitlistOffers(now){return sql.offerExpired.all(now).map(row=>({id:row.id,tierId:row.tier_id,attendeeId:row.attendee_id,quantity:row.quantity,expiresAt:row.expires_at}));},
    async acceptWaitlistOffer({offerId,attendeeId,now,bookingId,reference}){
      db.exec('BEGIN IMMEDIATE');try{
        const offer=sql.offerById.get(offerId);
        if(!offer||offer.status!=='pending'||offer.attendee_id!==attendeeId||offer.expires_at<=now){db.exec('ROLLBACK');return null;}
        const tier=sql.findTier.get(offer.tier_id);const event=sql.findEvent.get(tier.event_id);
        const booking={id:bookingId,reference,userId:attendeeId,eventId:event.id,tierId:tier.id,quantity:offer.quantity,amountCents:tier.price_cents*offer.quantity,status:'pending',createdAt:now};
        sql.ensureUser.run(attendeeId);sql.insertBooking.run(booking.id,booking.reference,booking.userId,booking.eventId,booking.tierId,booking.quantity,booking.amountCents,booking.status,null,booking.createdAt,null,null,null);
        db.prepare("UPDATE waitlist_offers SET status='accepted' WHERE id=? AND status='pending'").run(offerId);
        db.exec('COMMIT');return booking;
      }catch(error){db.exec('ROLLBACK');throw error;}
    },
    async expireWaitlistOffer(id,now){
      db.exec('BEGIN IMMEDIATE');try{
        const offer=sql.offerById.get(id);
        if(!offer||offer.status!=='pending'||offer.expires_at>now){db.exec('ROLLBACK');return null;}
        db.prepare("UPDATE waitlist_offers SET status='expired' WHERE id=? AND status='pending'").run(id);
        if(sql.releaseSeats.run(offer.quantity,offer.tier_id,offer.quantity).changes!==1)throw new Error('Offer seat release failed');
        db.exec('COMMIT');return {tierId:offer.tier_id,quantity:offer.quantity};
      }catch(error){db.exec('ROLLBACK');throw error;}
    },

    close() {
      if (db.isOpen) db.close();
    },
  };
}
