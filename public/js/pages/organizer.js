import { addTier, createEvent, myEvents, publishEvent, unpublishEvent } from '../api.js';
import { clear, el, formatDate, formatMoney } from '../ui.js';

const status = document.querySelector('#organizer-status');
const eventsList = document.querySelector('#organizer-events');
const tierEvent = document.querySelector('#tier-event');
const createForm = document.querySelector('#create-event-form');
const tierForm = document.querySelector('#add-tier-form');
let events = [];

function renderEvent(event) {
  const card = el('article', { class: 'booking-card' }, [
    el('h3', { text: event.title }),
    el('p', { class: 'meta', text: `${event.city} · ${event.venue ?? ''}` }),
    el('p', { class: 'meta', text: formatDate(event.startsAt) }),
    el('p', { text: `Status: ${event.status}` }),
  ]);
  const tiers = event.tiers ?? [];
  if (tiers.length) {
    const tierList = el('ul', { class: 'organizer-tier-list' });
    for (const tier of tiers) {
      tierList.append(el('li', { text: `${tier.name}: ${formatMoney(tier.priceCents)} · ${tier.seatsLeft} seats left` }));
    }
    card.append(tierList);
  } else {
    card.append(el('p', { class: 'meta', text: 'Add at least one ticket tier before publishing.' }));
  }
  const action = event.status === 'published' ? 'Unpublish' : 'Publish';
  const button = el('button', { type: 'button', text: action });
  button.disabled = tiers.length === 0 && action === 'Publish';
  button.addEventListener('click', async () => {
    button.disabled = true;
    status.textContent = `${action === 'Publish' ? 'Publishing' : 'Unpublishing'} ${event.title}…`;
    try {
      if (event.status === 'published') await unpublishEvent(event.id);
      else await publishEvent(event.id);
      await loadEvents(`${event.title} updated.`);
    } catch (error) {
      status.textContent = `Could not ${action.toLowerCase()} event: ${error.message}`;
      button.disabled = false;
    }
  });
  card.append(button);
  return el('li', {}, [card]);
}

async function loadEvents(message) {
  status.textContent = 'Loading your events…';
  clear(eventsList);
  try {
    const result = await myEvents();
    events = result.events;
    clear(tierEvent);
    if (!events.length) {
      tierEvent.append(el('option', { value: '', text: 'Create an event first' }));
      eventsList.append(el('li', { class: 'empty-state', text: 'You have no events yet.' }));
    } else {
      for (const event of events) tierEvent.append(el('option', { value: event.id, text: `${event.title} (${event.status})` }));
      for (const event of events) eventsList.append(renderEvent(event));
    }
    status.textContent = message ?? `${events.length} event(s) loaded`;
  } catch (error) {
    status.textContent = `Could not load your events: ${error.message}`;
  }
}

createForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = createForm.querySelector('button[type="submit"]');
  button.disabled = true;
  status.textContent = 'Creating event…';
  const values = Object.fromEntries(new FormData(createForm));
  try {
    values.startsAt = new Date(values.startsAt).toISOString();
    const created = await createEvent(values);
    createForm.reset();
    await loadEvents(`Draft created: ${created.title}.`);
    tierEvent.value = created.id;
  } catch (error) {
    status.textContent = `Could not create event: ${error.message}`;
  } finally {
    button.disabled = false;
  }
});

tierForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = tierForm.querySelector('button[type="submit"]');
  button.disabled = true;
  status.textContent = 'Adding ticket tier…';
  const values = Object.fromEntries(new FormData(tierForm));
  const eventId = values.eventId;
  delete values.eventId;
  values.priceCents = Number(values.priceCents);
  values.capacity = Number(values.capacity);
  try {
    await addTier(eventId, values);
    tierForm.reset();
    await loadEvents('Ticket tier added.');
    tierEvent.value = eventId;
  } catch (error) {
    status.textContent = `Could not add ticket tier: ${error.message}`;
  } finally {
    button.disabled = false;
  }
});

loadEvents();
