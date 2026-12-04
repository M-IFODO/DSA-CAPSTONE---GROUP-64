import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DomainError } from '../src/domain/errors.js';
import { filterEvents, searchEvents, sortEvents } from '../src/domain/eventSearch.js';

const events = [
  {
    id: 'evt-3',
    title: 'Gamma Concert',
    city: 'Lagos',
    venue: 'Civic Hall',
    startsAt: '2026-12-05T23:59:59.999Z',
    minPriceCents: 5000,
    seatsLeft: 0,
  },
  {
    id: 'evt-1',
    title: 'Alpha Meetup',
    city: 'Abuja',
    venue: 'Tech Loft',
    startsAt: '2026-12-05T09:00:00Z',
    minPriceCents: 1000,
    seatsLeft: 12,
  },
  {
    id: 'evt-2',
    title: 'Beta Concert',
    city: 'Lagos',
    venue: 'Open Arena',
    startsAt: '2026-12-05T09:00:00Z',
    minPriceCents: 2500,
    seatsLeft: 4,
  },
  {
    id: 'evt-no-tiers',
    title: 'Community Gathering',
    city: 'Lagos',
    venue: 'Library',
    startsAt: '2026-12-06T12:00:00Z',
    minPriceCents: null,
    seatsLeft: 0,
  },
];

const cloneEvents = () => events.map((event) => ({ ...event }));
const codeIs = (code) => (error) =>
  error instanceof DomainError && error.code === code;

describe('filterEvents', () => {
  it('matches title and venue text and city exactly, ignoring case', () => {
    assert.deepEqual(filterEvents(events, { q: 'jAZz' }), []);
    assert.deepEqual(filterEvents(events, { q: 'cOnCeRt' }).map((event) => event.id), [
      'evt-3',
      'evt-2',
    ]);
    assert.deepEqual(filterEvents(events, { q: 'TECH LOFT' }).map((event) => event.id), ['evt-1']);
    assert.deepEqual(filterEvents(events, { city: 'lAgOs' }).map((event) => event.id), [
      'evt-3',
      'evt-2',
      'evt-no-tiers',
    ]);
    assert.deepEqual(filterEvents(events, { city: 'lag' }), []);
  });

  it('uses inclusive date bounds and includes the whole date-only end day', () => {
    assert.deepEqual(
      filterEvents(events, { from: '2026-12-05', to: '2026-12-05' }).map((event) => event.id),
      ['evt-3', 'evt-1', 'evt-2'],
    );
    assert.deepEqual(
      filterEvents(events, { from: '2026-12-05T09:00:00Z' }).map((event) => event.id),
      ['evt-3', 'evt-1', 'evt-2', 'evt-no-tiers'],
    );
  });

  it('filters by cheapest price and availability without mutating input', () => {
    const input = cloneEvents();
    const before = input.map((event) => ({ ...event }));
    const result = filterEvents(input, { maxPriceCents: 2500, onlyAvailable: true });
    assert.deepEqual(result.map((event) => event.id), ['evt-1', 'evt-2']);
    assert.notEqual(result, input);
    assert.deepEqual(input, before);
  });

  it('returns a new empty list for empty input', () => {
    const input = [];
    const result = filterEvents(input, { q: 'missing' });
    assert.deepEqual(result, []);
    assert.notEqual(result, input);
  });

  it('rejects malformed criteria, dates, and non-whole or negative prices', () => {
    assert.throws(() => filterEvents(events, null), codeIs('VALIDATION'));
    assert.throws(() => filterEvents({}, {}), codeIs('VALIDATION'));
    assert.throws(() => filterEvents(events, { q: 1 }), codeIs('VALIDATION'));
    assert.throws(() => filterEvents(events, { from: '2026-02-30' }), codeIs('VALIDATION'));
    assert.throws(() => filterEvents(events, { to: 'not-a-date' }), codeIs('VALIDATION'));
    assert.throws(() => filterEvents(events, { maxPriceCents: 10.5 }), codeIs('VALIDATION'));
    assert.throws(() => filterEvents(events, { maxPriceCents: -1 }), codeIs('VALIDATION'));
  });
});

describe('sortEvents and searchEvents', () => {
  it('sorts by date, then title and ID, and leaves its input unchanged', () => {
    const input = cloneEvents();
    const before = input.map((event) => ({ ...event }));
    const result = sortEvents(input, 'date');
    assert.deepEqual(result.map((event) => event.id), ['evt-1', 'evt-2', 'evt-3', 'evt-no-tiers']);
    assert.notEqual(result, input);
    assert.deepEqual(input, before);
  });

  it('sorts by cheapest price first and leaves events without tiers last', () => {
    assert.deepEqual(sortEvents(events, 'price').map((event) => event.id), [
      'evt-1',
      'evt-2',
      'evt-3',
      'evt-no-tiers',
    ]);
  });

  it('sorts by most remaining seats, then title and ID', () => {
    assert.deepEqual(sortEvents(events, 'availability').map((event) => event.id), [
      'evt-1',
      'evt-2',
      'evt-no-tiers',
      'evt-3',
    ]);
  });

  it('returns a new empty list and rejects an unknown sort option', () => {
    const empty = [];
    const result = sortEvents(empty, 'price');
    assert.deepEqual(result, []);
    assert.notEqual(result, empty);
    assert.throws(() => sortEvents(events, 'unknown'), codeIs('VALIDATION'));
  });

  it('filters first and then sorts the results', () => {
    assert.deepEqual(
      searchEvents(events, { city: 'Lagos', onlyAvailable: true }, 'price').map((event) => event.id),
      ['evt-2'],
    );
  });
});
