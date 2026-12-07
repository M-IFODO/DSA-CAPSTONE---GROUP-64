import { listEvents } from '../api.js';
import { clear, el, formatDate, formatMoney } from '../ui.js';

const form = document.querySelector('#filters');
const qInput = document.querySelector('#q');
const citySelect = document.querySelector('#city');
const maxPriceInput = document.querySelector('#maxPrice');
const sortSelect = document.querySelector('#sort');
const statusEl = document.querySelector('#status');
const listEl = document.querySelector('#events');

function render(events) {
  clear(listEl);

  for (const event of events) {
    const lowestPrice = Math.min(...event.tiers.map((tier) => tier.priceCents));
    const seatsLeft = event.tiers.reduce((total, tier) => total + tier.seatsLeft, 0);

    listEl.append(
      el('li', { class: 'card' }, [
        el('h2', { text: event.title }),
        el('p', { class: 'meta', text: `${event.venue} · ${event.city}` }),
        el('p', { class: 'meta', text: formatDate(event.startsAt) }),
        el('p', { class: 'price', text: `From ${formatMoney(lowestPrice)}` }),
        el('p', { class: 'meta', text: `${seatsLeft} tickets available` }),
        el('a', {
          href: `/event.html?id=${encodeURIComponent(event.id)}`,
          text: 'View event',
        }),
      ]),
    );
  }
}

function filterOptions() {
  return {
    q: qInput.value.trim(),
    city: citySelect.value,
    maxPriceCents: maxPriceInput.value ? Number(maxPriceInput.value) * 100 : undefined,
    sort: sortSelect.value,
  };
}

async function loadEvents() {
  statusEl.textContent = 'Loading events…';
  clear(listEl);

  try {
    const { events } = await listEvents(filterOptions());
    render(events);
    statusEl.textContent = `${events.length} event(s) found`;
  } catch (error) {
    statusEl.textContent = `Could not load events: ${error.message}`;
  }
}

async function initialize() {
  statusEl.textContent = 'Loading events…';

  try {
    const { events } = await listEvents({});
    const cities = [...new Set(events.map((event) => event.city))].sort();
    for (const city of cities) {
      citySelect.append(el('option', { value: city, text: city }));
    }

    render(events);
    statusEl.textContent = `${events.length} event(s) found`;
  } catch (error) {
    statusEl.textContent = `Could not load events: ${error.message}`;
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  loadEvents();
});

initialize();
