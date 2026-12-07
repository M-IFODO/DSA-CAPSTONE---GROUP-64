import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { calculateRefund } from '../src/domain/refundPolicy.js';
import { DomainError } from '../src/domain/errors.js';
import { createClock } from '../src/lib/clock.js';

const DAY = 24 * 60 * 60 * 1000;
const start = new Date('2027-01-20T12:00:00.000Z');

describe('refund policy', () => {
  const refund = (daysBefore, amountCents = 10001) =>
    calculateRefund({ amountCents, startsAt: start, now: new Date(start.getTime() - daysBefore * DAY) });

  it('refunds 100% at exactly 7 days', () => assert.equal(refund(7), 10001));
  it('refunds 50% at 6 days 23 hours', () => assert.equal(refund(6 + 23 / 24), 5000));
  it('refunds 50% at exactly 2 days', () => assert.equal(refund(2), 5000));
  it('refunds 0% at 1 day 23 hours', () => assert.equal(refund(1 + 23 / 24), 0));
  it('throws EVENT_STARTED when the event has started', () => {
    assert.throws(() => calculateRefund({ amountCents: 100, startsAt: start, now: start }), (error) =>
      error instanceof DomainError && error.code === 'EVENT_STARTED');
  });
  it('rejects non-whole-cent amounts', () => {
    assert.throws(() => calculateRefund({ amountCents: 1.5, startsAt: start, now: new Date() }));
  });
});

describe('controllable clock', () => {
  it('returns a fresh Date for the frozen instant', () => {
    const instant = new Date('2027-01-01T00:00:00.000Z');
    const clock = createClock(() => instant);
    const first = clock.now();
    first.setFullYear(2000);
    assert.equal(clock.now().toISOString(), instant.toISOString());
  });
});
