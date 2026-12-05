import { DomainError } from './errors.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Calculate a refund in whole cents.
 * At least 7 days: 100%; at least 2 days: 50%; less than 2 days: 0%.
 */
export function calculateRefund({ amountCents, startsAt, now }) {
  if (!Number.isSafeInteger(amountCents) || amountCents < 0) {
    throw new DomainError('VALIDATION', 'amountCents must be a non-negative whole number');
  }
  const start = new Date(startsAt).getTime();
  const current = new Date(now).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(current)) {
    throw new DomainError('VALIDATION', 'startsAt and now must be valid dates');
  }
  if (current >= start) {
    throw new DomainError('EVENT_STARTED', 'The event has already started');
  }

  const timeUntilStart = start - current;
  const percentage = timeUntilStart >= 7 * DAY_MS ? 100 : timeUntilStart >= 2 * DAY_MS ? 50 : 0;
  return Math.floor((amountCents * percentage) / 100);
}
