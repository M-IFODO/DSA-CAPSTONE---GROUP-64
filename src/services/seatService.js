export function createSeatService({ repository, waitlistService }) {
  return {
    async releaseForBooking({bookingId,expectedStatus,nextStatus,cancelledAt}) {
      const result=await repository.compareAndSetAndReleaseBookingSeats({bookingId,expectedStatus,nextStatus,cancelledAt});
      if(result) await waitlistService.offerFreedSeats(result);
      return result;
    },
    async offerFreedSeats({tierId,quantity}) { return waitlistService.offerFreedSeats({tierId,quantity}); },
    async releaseForBooking({ bookingId, expectedStatus, nextStatus, cancelledAt }) {
      const result = await repository.compareAndSetAndReleaseBookingSeats({ bookingId, expectedStatus, nextStatus, cancelledAt });
      if (!result) return null;
      await waitlistService.offerFreedSeats(result);
      return result;
    },
  };
}
