export function createMaintenanceJob({ repository, seatService, waitlistService, clock, holdDurationMs = 15 * 60 * 1000 }) {
  return async function runMaintenance() {
    const now = clock.now();
    const cutoff = new Date(now.getTime() - holdDurationMs).toISOString();
    const expired = await repository.findExpiredPendingBookings(cutoff);
    const results = [];
    for (const booking of expired) {
      const released = await seatService.releaseForBooking({
        bookingId: booking.id, expectedStatus: 'pending', nextStatus: 'cancelled', cancelledAt: now.toISOString(),
      });
      results.push({ bookingId: booking.id, expired: Boolean(released) });
    }
    const passedOffers = await waitlistService.passExpiredOffers();
    return { expiredBookings: results, passedOffers };
  };
}
