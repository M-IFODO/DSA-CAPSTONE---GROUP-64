import { performance } from 'node:perf_hooks';

const bookingCount = 100_000;
const lookupCount = 500;
const bookings = [];
const bookingsById = new Map();

for (let index = 0; index < bookingCount; index += 1) {
  const booking = { id: `booking-${index}`, amountCents: index };
  bookings.push(booking);
  bookingsById.set(booking.id, booking);
}

const lookups = Array.from(
  { length: lookupCount },
  (_, index) => `booking-${bookingCount - lookupCount + index}`,
);

let start = performance.now();
for (const id of lookups) {
  bookings.find((booking) => booking.id === id);
}
const arrayFindMs = performance.now() - start;

start = performance.now();
for (const id of lookups) {
  bookingsById.get(id);
}
const mapGetMs = performance.now() - start;
const speedup = arrayFindMs / Math.max(mapGetMs, Number.EPSILON);

console.log(`Bookings: ${bookingCount.toLocaleString()}`);
console.log(`Worst-case Array.find (${lookupCount} lookups): ${arrayFindMs.toFixed(3)} ms`);
console.log(`Map.get (${lookupCount} lookups): ${mapGetMs.toFixed(3)} ms`);
console.log(`Map.get speed-up: ${speedup.toFixed(1)}x`);
