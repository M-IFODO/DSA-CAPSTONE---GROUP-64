import { DomainError } from './errors.js';
import { newId, newReference } from './ids.js';
import { Queue } from './waitlistQueue.js';

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|[+-]\d{2}:\d{2}))?$/;
export const MAX_TICKETS_PER_BOOKING = 10;

export function createStore() {
  return {
    events: new Map(),
    tiers: new Map(),
    bookings: new Map(),
    bookingsByReference: new Map(),
    waitlists: new Map(),
  };
}

function requireStore(store) {
  if (
    !store ||
    !(store.events instanceof Map) ||
    !(store.tiers instanceof Map) ||
    !(store.bookings instanceof Map) ||
    !(store.bookingsByReference instanceof Map) ||
    !(store.waitlists instanceof Map)
  ) {
    throw new DomainError('VALIDATION', 'A valid store is required');
  }
}

function requireObject(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new DomainError('VALIDATION', `${label} must be an object`);
  }
  return value;
}

function requireText(value, label) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new DomainError('VALIDATION', `${label} is required`);
  }
  return value.trim();
}

function parseIsoDate(value, label) {
  if (typeof value !== 'string') {
    throw new DomainError('VALIDATION', `${label} must be an ISO date`);
  }
  const match = ISO_DATE.exec(value);
  const timestamp = Date.parse(value);
  if (!match || !Number.isFinite(timestamp)) {
    throw new DomainError('VALIDATION', `${label} must be an ISO date`);
  }

  const [, yearText, monthText, dayText] = match;
  const date = new Date(0);
  date.setUTCFullYear(Number(yearText), Number(monthText) - 1, Number(dayText));
  if (
    date.getUTCFullYear() !== Number(yearText) ||
    date.getUTCMonth() !== Number(monthText) - 1 ||
    date.getUTCDate() !== Number(dayText)
  ) {
    throw new DomainError('VALIDATION', `${label} must be an ISO date`);
  }
  return new Date(timestamp);
}

function requireEvent(store, eventId) {
  requireStore(store);
  const id = requireText(eventId, 'Event ID');
  const event = store.events.get(id);
  if (!event) throw new DomainError('NOT_FOUND', 'Event not found');
  return event;
}

export function createEvent(
  store,
  input,
  positionalCity,
  positionalVenue,
  positionalStartsAt,
  positionalOrganizerId,
) {
  requireStore(store);
  const eventInput = typeof input === 'string'
    ? {
        title: input,
        city: positionalCity,
        venue: positionalVenue,
        startsAt: positionalStartsAt,
        organizerId: positionalOrganizerId,
      }
    : requireObject(input, 'Event');
  const title = requireText(eventInput.title, 'Title');
  const city = requireText(eventInput.city, 'City');
  const venue = eventInput.venue === undefined ? '' : eventInput.venue;
  if (typeof venue !== 'string') {
    throw new DomainError('VALIDATION', 'Venue must be a string');
  }
  const startsAt = parseIsoDate(eventInput.startsAt, 'Start time');
  const organizerId = eventInput.organizerId === undefined
    ? undefined
    : requireText(eventInput.organizerId, 'Organizer ID');

  const event = {
    id: newId(),
    title,
    city,
    venue: venue.trim(),
    startsAt: startsAt.toISOString(),
    ...(organizerId === undefined ? {} : { organizerId }),
    status: 'draft',
    tierIds: [],
  };
  store.events.set(event.id, event);
  return event;
}

export function addTier(store, eventId, input) {
  const event = requireEvent(store, eventId);
  const tierInput = requireObject(input, 'Ticket tier');
  const name = requireText(tierInput.name, 'Tier name');
  const { priceCents, capacity } = tierInput;
  if (!Number.isSafeInteger(priceCents) || priceCents < 0) {
    throw new DomainError('VALIDATION', 'Price must be a non-negative whole number of cents');
  }
  if (!Number.isSafeInteger(capacity) || capacity < 1) {
    throw new DomainError('VALIDATION', 'Capacity must be a positive whole number');
  }

  const tier = {
    id: newId(),
    eventId: event.id,
    name,
    priceCents,
    capacity,
    sold: 0,
  };
  store.tiers.set(tier.id, tier);
  event.tierIds.push(tier.id);
  return tier;
}

export function publishEvent(store, eventId) {
  const event = requireEvent(store, eventId);
  if (event.tierIds.length === 0) {
    throw new DomainError('INVALID_STATE', 'Add at least one ticket tier before publishing');
  }
  event.status = 'published';
  return event;
}

export function unpublishEvent(store, eventId) {
  const event = requireEvent(store, eventId);
  event.status = 'draft';
  return event;
}

function summarizeEvent(event, tiers) {
  const prices = tiers.map((tier) => tier.priceCents);
  return {
    id: event.id,
    title: event.title,
    city: event.city,
    venue: event.venue,
    startsAt: event.startsAt,
    status: event.status,
    tierCount: tiers.length,
    minPriceCents: prices.length === 0 ? null : Math.min(...prices),
    maxPriceCents: prices.length === 0 ? null : Math.max(...prices),
    seatsLeft: tiers.reduce((total, tier) => total + tier.capacity - tier.sold, 0),
  };
}

export function listEventSummaries(store, options = {}) {
  requireStore(store);
  const { publishedOnly = true } = requireObject(options, 'List options');
  if (typeof publishedOnly !== 'boolean') {
    throw new DomainError('VALIDATION', 'publishedOnly must be a boolean');
  }

  const summaries = [];
  for (const event of store.events.values()) {
    if (publishedOnly && event.status !== 'published') continue;
    const tiers = event.tierIds.map((tierId) => {
      const tier = store.tiers.get(tierId);
      if (!tier) throw new DomainError('INVALID_STATE', 'Event references a missing ticket tier');
      return tier;
    });
    summaries.push(summarizeEvent(event, tiers));
  }
  return summaries;
}

export function bookTickets(store, tierId, input, positionalQuantity) {
  requireStore(store);
  const id = requireText(tierId, 'Ticket tier ID');
  const tier = store.tiers.get(id);
  if (!tier) throw new DomainError('NOT_FOUND', 'Ticket tier not found');

  const bookingInput = typeof input === 'string'
    ? { userId: input, quantity: positionalQuantity }
    : requireObject(input, 'Booking');
  const quantity = bookingInput.quantity;
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > MAX_TICKETS_PER_BOOKING) {
    throw new DomainError(
      'VALIDATION',
      `Quantity must be a whole number from 1 to ${MAX_TICKETS_PER_BOOKING}`,
    );
  }
  const attendeeId = requireText(
    bookingInput.userId === undefined ? bookingInput.attendeeId : bookingInput.userId,
    'User ID',
  );
  const event = store.events.get(tier.eventId);
  if (!event || event.status !== 'published') {
    throw new DomainError('INVALID_STATE', 'Tickets can only be booked for published events');
  }
  if (tier.capacity - tier.sold < quantity) {
    throw new DomainError('SOLD_OUT', 'Not enough tickets are available', {
      seatsLeft: tier.capacity - tier.sold,
    });
  }

  const amountCents = tier.priceCents * quantity;
  if (!Number.isSafeInteger(amountCents)) {
    throw new DomainError('VALIDATION', 'Booking amount exceeds the supported whole-cent range');
  }
  let reference = newReference();
  while (store.bookingsByReference.has(reference)) reference = newReference();

  const booking = {
    id: newId(),
    reference,
    attendeeId,
    userId: attendeeId,
    tierId: tier.id,
    quantity,
    amountCents,
    status: 'pending',
  };
  tier.sold += quantity;
  store.bookings.set(booking.id, booking);
  store.bookingsByReference.set(booking.reference, booking.id);
  return booking;
}

export function seatsLeft(store, tierId) {
  requireStore(store);
  const id = requireText(tierId, 'Ticket tier ID');
  const tier = store.tiers.get(id);
  if (!tier) throw new DomainError('NOT_FOUND', 'Ticket tier not found');
  return tier.capacity - tier.sold;
}

export function getAvailability(store, eventOrTierId) {
  requireStore(store);
  const id = requireText(eventOrTierId, 'Event or ticket tier ID');
  const tier = store.tiers.get(id);
  if (tier) return availabilityForTier(tier);

  const event = store.events.get(id);
  if (!event) throw new DomainError('NOT_FOUND', 'Event or ticket tier not found');
  return event.tierIds.map((tierId) => {
    const eventTier = store.tiers.get(tierId);
    if (!eventTier) throw new DomainError('INVALID_STATE', 'Event references a missing ticket tier');
    return availabilityForTier(eventTier);
  });
}

function availabilityForTier(tier) {
  return {
    tierId: tier.id,
    name: tier.name,
    capacity: tier.capacity,
    sold: tier.sold,
    seatsLeft: tier.capacity - tier.sold,
    soldOut: tier.capacity === tier.sold,
  };
}

export function findBookingByReference(store, reference) {
  requireStore(store);
  const code = requireText(reference, 'Booking reference');
  const bookingId = store.bookingsByReference.get(code);
  return bookingId === undefined ? undefined : store.bookings.get(bookingId);
}

export function cancelBooking(store, reference) {
  requireStore(store);
  const booking = findBookingByReference(store, reference);
  if (!booking) throw new DomainError('NOT_FOUND', 'Booking not found');
  if (booking.status === 'cancelled') {
    throw new DomainError('INVALID_STATE', 'Booking has already been cancelled');
  }
  const tier = store.tiers.get(booking.tierId);
  if (!tier) throw new DomainError('INVALID_STATE', 'Booking references a missing ticket tier');
  if (!Number.isSafeInteger(tier.sold) || tier.sold < booking.quantity) {
    throw new DomainError('INVALID_STATE', 'Ticket inventory is inconsistent with this booking');
  }

  tier.sold -= booking.quantity;
  booking.status = 'cancelled';
  return booking;
}

export function joinWaitlist(store, tierId, userId, quantity) {
  requireStore(store);
  const id = requireText(tierId, 'Ticket tier ID');
  const personId = requireText(userId, 'User ID');
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > MAX_TICKETS_PER_BOOKING) {
    throw new DomainError(
      'VALIDATION',
      `Quantity must be a whole number from 1 to ${MAX_TICKETS_PER_BOOKING}`,
    );
  }
  const tier = store.tiers.get(id);
  if (!tier) throw new DomainError('NOT_FOUND', 'Ticket tier not found');
  if (tier.capacity - tier.sold >= quantity) {
    throw new DomainError('NOT_SOLD_OUT', 'Tickets are available for this quantity');
  }

  let queue = store.waitlists.get(id);
  if (!queue) {
    queue = new Queue();
    store.waitlists.set(id, queue);
  }
  const entry = { userId: personId, attendeeId: personId, tierId: id, quantity };
  queue.enqueue(entry);
  return entry;
}

export function offerNextOnWaitlist(store, tierId) {
  requireStore(store);
  const id = requireText(tierId, 'Ticket tier ID');
  const tier = store.tiers.get(id);
  if (!tier) throw new DomainError('NOT_FOUND', 'Ticket tier not found');
  const queue = store.waitlists.get(id);
  const next = queue?.peek();
  if (!next || tier.capacity - tier.sold < next.quantity) return undefined;
  return { ...queue.dequeue(), status: 'offered' };
}
