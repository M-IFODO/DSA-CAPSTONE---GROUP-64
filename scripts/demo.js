import {
  addTier,
  bookTickets,
  cancelBooking,
  createEvent,
  createStore,
  findBookingByReference,
  joinWaitlist,
  offerNextOnWaitlist,
  publishEvent,
} from '../src/domain/inventory.js';

const moneyInNaira = (amountCents) => `₦${(amountCents / 100).toFixed(2)}`;
const store = createStore();
const event = createEvent(
  store,
  'Lagos Live',
  'Lagos',
  'Civic Hall',
  '2027-01-15T18:00:00Z',
  'organizer-1',
);
const general = addTier(store, event.id, {
  name: 'General',
  priceCents: 250000,
  capacity: 3,
});
addTier(store, event.id, {
  name: 'VIP',
  priceCents: 500000,
  capacity: 10,
});
publishEvent(store, event.id);

const adaBooking = bookTickets(store, general.id, 'ada', 2);
console.log(`Ada booked 2 General tickets for ${moneyInNaira(adaBooking.amountCents)}.`);

try {
  bookTickets(store, general.id, 'bayo', 2);
} catch (error) {
  if (error.code !== 'SOLD_OUT') throw error;
  console.log(`Bayo's request was refused: ${error.code} (${error.details.seatsLeft} seats left).`);
}

const bayoBooking = bookTickets(store, general.id, 'bayo', 1);
console.log(`Bayo booked 1 General ticket for ${moneyInNaira(bayoBooking.amountCents)}.`);

joinWaitlist(store, general.id, 'chidi', 2);
joinWaitlist(store, general.id, 'dara', 1);
console.log('Chidi and Dara joined the waitlist.');
console.log(`Booking lookup: ${findBookingByReference(store, adaBooking.reference).userId} (${adaBooking.reference}).`);

cancelBooking(store, adaBooking.reference);
console.log('Ada cancelled her booking.');
try {
  cancelBooking(store, adaBooking.reference);
} catch (error) {
  if (error.code !== 'INVALID_STATE') throw error;
  console.log(`Second cancellation refused: ${error.code}.`);
}

const next = offerNextOnWaitlist(store, general.id);
console.log(`Next person on waitlist: ${next?.userId ?? 'no eligible person'}.`);
