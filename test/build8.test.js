import test from 'node:test';
import assert from 'node:assert/strict';
import { createClock } from '../src/lib/clock.js';
import { createMockPaymentGateway } from '../src/lib/mockPaymentGateway.js';
import { createMemoryRepository } from '../src/repositories/memory.js';
import { createSqliteRepository } from '../src/repositories/sqlite.js';
import { createEventService } from '../src/services/eventService.js';
import { createBookingService } from '../src/services/bookingService.js';
import { createWaitlistService } from '../src/services/waitlistService.js';
import { createSeatService } from '../src/services/seatService.js';
import { createMaintenanceJob } from '../src/jobs/maintenance.js';

const DAY=24*60*60*1000;
async function setup(makeRepository=createMemoryRepository) {
  let instant=new Date('2030-01-01T00:00:00.000Z');
  const clock=createClock(()=>instant);
  const repository=makeRepository();
  const gateway=createMockPaymentGateway();
  const events=createEventService({repository});
  const event=await events.createEvent('organizer',{title:'Build 8 event',city:'Lagos',startsAt:new Date(instant.getTime()+10*DAY).toISOString()});
  const tier=await events.addTier('organizer',event.id,{name:'General',priceCents:999,capacity:3});
  await events.publishEvent('organizer',event.id);
  const waitlistService=createWaitlistService({repository,clock,offerDurationMs:1000});
  const seatService=createSeatService({repository,waitlistService});
  const bookings=createBookingService({repository,paymentGateway:gateway,now:()=>clock.now(),seatService,holdDurationMs:30*60*1000});
  return {repository,gateway,events,event,tier,clock,waitlistService,seatService,bookings,setTime(value){instant=new Date(value);}};
}

for (const [name,makeRepository] of [['memory',createMemoryRepository],['sqlite',createSqliteRepository]]) {
  test(`Build 8 cancellation is atomic with the ${name} repository`,async()=>{
    const s=await setup(makeRepository);
    const booking=await s.bookings.book('attendee',{tierId:s.tier.id,quantity:2});
    await s.bookings.pay('attendee',booking.reference,{paymentToken:'tok_success'});
    const results=await Promise.allSettled([
      s.bookings.cancel('attendee',booking.reference),
      s.bookings.cancel('attendee',booking.reference),
    ]);
    assert.equal(results.filter(x=>x.status==='fulfilled').length,1);
    assert.equal(results.filter(x=>x.status==='rejected').length,1);
    assert.equal(results.find(x=>x.status==='fulfilled').value.refundAmountCents,1998);
    assert.equal(s.gateway.refundCount,1);
    assert.equal((await s.repository.findTier(s.tier.id)).sold,0);
    s.repository.close?.();
  });

  test(`Build 8 waitlist FIFO offers hold and pass seats with the ${name} repository`,async()=>{
    const s=await setup(makeRepository);
    const full=await s.bookings.book('buyer',{tierId:s.tier.id,quantity:3});
    await s.waitlistService.join({tierId:s.tier.id,attendeeId:'A'});
    await s.waitlistService.join({tierId:s.tier.id,attendeeId:'B'});
    await assert.rejects(s.waitlistService.join({tierId:s.tier.id,attendeeId:'A'}),{code:'ALREADY_ON_WAITLIST'});
    await s.bookings.cancel('buyer',full.reference);
    const [offerA]=await s.waitlistService.listMine('A');
    assert.equal(offerA.attendeeId,'A');
    assert.equal((await s.repository.findTier(s.tier.id)).sold,3,'the three offered seats stay reserved');
    s.setTime(offerA.expiresAt);
    await assert.rejects(s.waitlistService.accept({offerId:offerA.id,attendeeId:'A'}),{code:'OFFER_EXPIRED'});
    await s.waitlistService.passExpiredOffers();
    const [offerB]=await s.waitlistService.listMine('B');
    assert.equal(offerB.attendeeId,'B');
    assert.equal((await s.repository.findTier(s.tier.id)).sold,3);
    s.setTime(new Date(Date.parse(offerB.expiresAt)-1));
    const accepted=await s.waitlistService.accept({offerId:offerB.id,attendeeId:'B'});
    assert.equal(accepted.status,'pending');
    s.repository.close?.();
  });
}

test('maintenance cancels an expired unpaid hold and leaves paid bookings alone',async()=>{
  const s=await setup();
  const expired=await s.bookings.book('A',{tierId:s.tier.id,quantity:1});
  const paid=await s.bookings.book('B',{tierId:s.tier.id,quantity:1});
  await s.bookings.pay('B',paid.reference,{paymentToken:'tok_success'});
  s.setTime(new Date(Date.parse(expired.createdAt)+30*60*1000));
  const job=createMaintenanceJob({repository:s.repository,seatService:s.seatService,waitlistService:s.waitlistService,clock:s.clock,holdDurationMs:30*60*1000});
  const result=await job();
  assert.equal(result.expiredBookings.length,1);
  assert.equal(result.expiredBookings[0].expired,true);
  assert.equal((await s.repository.findBookingByReference(expired.reference)).status,'cancelled');
  assert.equal((await s.repository.findBookingByReference(paid.reference)).status,'paid');
  assert.equal((await s.repository.findTier(s.tier.id)).sold,1);
});

test('payment rejects an unpaid hold at its exact expiry deadline',async()=>{
  const s=await setup();
  const booking=await s.bookings.book('A',{tierId:s.tier.id,quantity:1});
  s.setTime(new Date(Date.parse(booking.createdAt)+30*60*1000));
  await assert.rejects(s.bookings.pay('A',booking.reference,{paymentToken:'tok_success'}),{code:'BOOKING_EXPIRED'});
  assert.equal(s.gateway.chargeCount,0);
  assert.equal((await s.repository.findTier(s.tier.id)).sold,0);
});
