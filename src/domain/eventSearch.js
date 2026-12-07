import { DomainError } from './errors.js';
import { mergeSort } from './sorting.js';

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2}))?$/;
const DAY_MS = 24 * 60 * 60 * 1000;

function requireSummaries(summaries) {
  if (!Array.isArray(summaries)) {
    throw new DomainError('VALIDATION', 'Event summaries must be an array');
  }
  for (const summary of summaries) {
    if (!summary || typeof summary !== 'object' || Array.isArray(summary)) {
      throw new DomainError('VALIDATION', 'Each event summary must be an object');
    }
  }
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

function readPrice(summary) {
  return summary.minPriceCents ?? null;
}

function readSeatsLeft(summary) {
  return summary.seatsLeft ?? 0;
}

function compareText(left, right) {
  const leftText = String(left ?? '');
  const rightText = String(right ?? '');
  if (leftText < rightText) return -1;
  if (leftText > rightText) return 1;
  return 0;
}

function compareTitleThenId(left, right) {
  return compareText(left.title, right.title) || compareText(left.id, right.id);
}

export function filterEvents(summaries, criteria = {}) {
  requireSummaries(summaries);
  if (!criteria || typeof criteria !== 'object' || Array.isArray(criteria)) {
    throw new DomainError('VALIDATION', 'Search criteria must be an object');
  }

  const { q, city, from, to, maxPriceCents, onlyAvailable } = criteria;
  if (q !== undefined && typeof q !== 'string') {
    throw new DomainError('VALIDATION', 'Search query must be a string');
  }
  if (city !== undefined && typeof city !== 'string') {
    throw new DomainError('VALIDATION', 'City must be a string');
  }
  const fromDate = from === undefined ? null : parseIsoDate(from, 'From date');
  let toDate = to === undefined ? null : parseIsoDate(to, 'To date');
  if (toDate && /^\d{4}-\d{2}-\d{2}$/.test(to)) {
    toDate = new Date(toDate.getTime() + DAY_MS - 1);
  }
  if (fromDate && toDate && fromDate > toDate) {
    throw new DomainError('VALIDATION', 'From date must not be after to date');
  }
  if (
    maxPriceCents !== undefined &&
    (!Number.isSafeInteger(maxPriceCents) || maxPriceCents < 0)
  ) {
    throw new DomainError('VALIDATION', 'Maximum price must be a non-negative whole number of cents');
  }
  if (onlyAvailable !== undefined && typeof onlyAvailable !== 'boolean') {
    throw new DomainError('VALIDATION', 'onlyAvailable must be a boolean');
  }

  const query = q?.trim().toLowerCase();
  const normalizedCity = city?.trim().toLowerCase();
  return summaries.filter((summary) => {
    if (
      query &&
      !String(summary.title ?? '').toLowerCase().includes(query) &&
      !String(summary.venue ?? '').toLowerCase().includes(query)
    ) {
      return false;
    }
    if (normalizedCity && String(summary.city ?? '').trim().toLowerCase() !== normalizedCity) {
      return false;
    }
    if (fromDate || toDate) {
      const startsAt = parseIsoDate(summary.startsAt, 'Event start time');
      if (fromDate && startsAt < fromDate) return false;
      if (toDate && startsAt > toDate) return false;
    }
    if (maxPriceCents !== undefined) {
      const price = readPrice(summary);
      if (price === null) return false;
      if (!Number.isSafeInteger(price) || price < 0) {
        throw new DomainError('VALIDATION', 'Cheapest event price must be a non-negative whole number');
      }
      if (price > maxPriceCents) return false;
    }
    if (onlyAvailable && readSeatsLeft(summary) <= 0) return false;
    return true;
  });
}

export function sortEvents(summaries, sortBy = 'date') {
  requireSummaries(summaries);
  if (!['date', 'price', 'availability'].includes(sortBy)) {
    throw new DomainError('VALIDATION', `Unknown event sort: ${sortBy}`);
  }

  if (sortBy === 'date') {
    for (const summary of summaries) parseIsoDate(summary.startsAt, 'Event start time');
  } else if (sortBy === 'price') {
    for (const summary of summaries) {
      const price = readPrice(summary);
      if (price !== null && (!Number.isSafeInteger(price) || price < 0)) {
        throw new DomainError('VALIDATION', 'Event prices must be non-negative whole numbers of cents');
      }
    }
  } else {
    for (const summary of summaries) {
      const seatsLeft = readSeatsLeft(summary);
      if (!Number.isSafeInteger(seatsLeft) || seatsLeft < 0) {
        throw new DomainError('VALIDATION', 'Available seats must be a non-negative whole number');
      }
    }
  }

  const compare = (left, right) => {
    let order = 0;
    if (sortBy === 'date') {
      order = parseIsoDate(left.startsAt, 'Event start time') -
        parseIsoDate(right.startsAt, 'Event start time');
    } else if (sortBy === 'price') {
      const leftPrice = readPrice(left);
      const rightPrice = readPrice(right);
      if (leftPrice === null && rightPrice !== null) order = 1;
      else if (leftPrice !== null && rightPrice === null) order = -1;
      else if (leftPrice !== null && rightPrice !== null) order = leftPrice - rightPrice;
    } else {
      order = readSeatsLeft(right) - readSeatsLeft(left);
    }
    return order || compareTitleThenId(left, right);
  };

  return mergeSort(summaries, compare);
}

export function searchEvents(summaries, criteria = {}, sortBy = 'date') {
  return sortEvents(filterEvents(summaries, criteria), sortBy);
}

// A summary is what the event list shows: the event plus numbers from its tiers.
export function summarizeEvent(event, tiers) {
  return {
    id: event.id,
    title: event.title,
    city: event.city,
    venue: event.venue,
    startsAt: event.startsAt,
    status: event.status,
    tierCount: tiers.length,
    minPriceCents: tiers.length ? Math.min(...tiers.map((t) => t.priceCents)) : null,
    seatsLeft: tiers.reduce((total, t) => total + (t.capacity - t.sold), 0),
  };
}