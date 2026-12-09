import { listEvents } from '../api.js';
import { clear, el, formatDate, formatMoney } from '../ui.js';

const searchForm = document.querySelector('#search-form');
const filtersForm = document.querySelector('#filters');
const qInput = document.querySelector('#q');
const citySelect = document.querySelector('#city');
const fromInput = document.querySelector('#from');
const toInput = document.querySelector('#to');
const maxPriceInput = document.querySelector('#maxPrice');
const sortSelect = document.querySelector('#sort');
const availableInput = document.querySelector('#onlyAvailable');
const statusEl = document.querySelector('#status');
const listEl = document.querySelector('#events-list');

function eventCard(event, index) {
  const tiers = Array.isArray(event.tiers) ? event.tiers : [];
  const lowestPrice = Number.isFinite(event.minPriceCents)
    ? event.minPriceCents
    : tiers.length ? Math.min(...tiers.map((tier) => tier.priceCents)) : 0;
  const seatsLeft = Number.isFinite(event.seatsLeft)
    ? event.seatsLeft
    : tiers.reduce((total, tier) => total + tier.seatsLeft, 0);
  const soldOut = seatsLeft === 0;
  const band = ['band-blue', 'band-plum', 'band-amber', 'band-teal'][index % 4];
  const article = el('article', { class: `event-card${soldOut ? ' is-sold-out' : ''}` });
  const bandEl = el('div', { class: `event-band ${band}` }, [
    el('span', { class: 'date-badge', text: formatDate(event.startsAt) }),
  ]);
  const body = el('div', { class: 'event-card-body' }, [
    el('p', { class: `availability-badge${soldOut ? ' badge-soldout' : seatsLeft < 20 ? ' badge-few' : ''}`, text: soldOut ? 'Sold out' : seatsLeft < 20 ? 'Few seats left' : 'Tickets available' }),
    el('h3', { text: event.title }),
    el('p', { class: 'event-location', text: `${event.city} · ${event.venue}` }),
    el('p', { class: 'event-price', text: `From ${formatMoney(lowestPrice)}` }),
  ]);
  body.append(soldOut
    ? el('button', { class: 'event-action', type: 'button', disabled: true, text: 'Sold out' })
    : el('a', { class: 'event-action', href: `/event.html?id=${encodeURIComponent(event.id)}`, text: 'Get tickets' }));
  article.append(bandEl, body);
  return el('li', {}, [article]);
}

function render(events) {
  clear(listEl);
  if (!events.length) {
    listEl.append(el('li', { class: 'empty-state', text: 'No events match those filters. Try changing your search.' }));
    return;
  }
  events.forEach((event, index) => listEl.append(eventCard(event, index)));
}

function filterOptions() {
  return {
    q: qInput.value.trim(),
    city: citySelect.value,
    from: fromInput.value,
    to: toInput.value,
    maxPriceCents: maxPriceInput.value ? Number(maxPriceInput.value) * 100 : undefined,
    onlyAvailable: availableInput.checked,
    sort: sortSelect.value,
  };
}

async function loadEvents() {
  statusEl.textContent = 'Loading events…';
  clear(listEl);
  try {
    const { events, total } = await listEvents(filterOptions());
    render(events);
    const count = total ?? events.length;
    statusEl.textContent = `${count} event${count === 1 ? '' : 's'} found`;
  } catch (error) {
    statusEl.textContent = `Could not load events: ${error.message}`;
  }
}

async function initialize() {
  statusEl.textContent = 'Loading events…';
  try {
    const { events, total } = await listEvents({});
    const cities = [...new Set(events.map((event) => event.city))].sort();
    for (const city of cities) citySelect.append(el('option', { value: city, text: city }));
    render(events);
    statusEl.textContent = `${total ?? events.length} events found`;
  } catch (error) {
    statusEl.textContent = `Could not load events: ${error.message}`;
  }
}

searchForm.addEventListener('submit', (event) => {
  event.preventDefault();
  loadEvents();
  document.querySelector('#events').scrollIntoView({ behavior: 'smooth' });
});
filtersForm.addEventListener('submit', (event) => { event.preventDefault(); loadEvents(); });
document.querySelector('#clear-filters').addEventListener('click', () => {
  filtersForm.reset();
  qInput.value = '';
  loadEvents();
});

initialize();
