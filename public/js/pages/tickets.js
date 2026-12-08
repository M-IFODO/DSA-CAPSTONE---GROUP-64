import { cancelBooking, myBookings, refundPreview } from '../api.js';
import { clear, el, formatDate, formatMoney } from '../ui.js';

const status = document.querySelector('#tickets-status');
const list = document.querySelector('#bookings-list');

function cancelPanel(booking) {
  const panel = el('div', { class: 'cancel-panel', hidden: true });
  const previewButton = el('button', { type: 'button', class: 'secondary-button', text: 'Cancel booking' });
  previewButton.addEventListener('click', async () => {
    previewButton.disabled = true;
    panel.hidden = false;
    panel.textContent = 'Checking the refund amount…';
    try {
      const preview = await refundPreview(booking.reference);
      clear(panel);
      panel.append(el('p', { text: `Refund preview: ${formatMoney(preview.amountCents)}.` }));
      const confirmButton = el('button', { type: 'button', text: 'Confirm cancellation' });
      const keepButton = el('button', { type: 'button', class: 'secondary-button', text: 'Keep booking' });
      keepButton.addEventListener('click', () => { panel.hidden = true; previewButton.disabled = false; });
      confirmButton.addEventListener('click', async () => {
        confirmButton.disabled = true;
        panel.textContent = 'Cancelling booking…';
        try {
          await cancelBooking(booking.reference);
          await loadBookings('Booking cancelled.');
        } catch (error) {
          panel.textContent = error.message;
          previewButton.disabled = false;
        }
      });
      panel.append(confirmButton, keepButton);
    } catch (error) {
      panel.textContent = `Could not get the refund preview: ${error.message}`;
      previewButton.disabled = false;
    }
  });
  return { previewButton, panel };
}

function bookingCard(booking) {
  const event = booking.event ?? {};
  const card = el('article', { class: 'booking-card' }, [
    el('h2', { text: event.title ?? 'Event details unavailable' }),
    el('p', { class: 'meta', text: `${event.city ?? ''}${event.venue ? ` · ${event.venue}` : ''}` }),
    el('p', { class: 'meta', text: event.startsAt ? formatDate(event.startsAt) : '' }),
    el('p', { text: `Status: ${booking.status}` }),
    el('p', { text: `${booking.quantity} × ${booking.tierName ?? 'ticket'} — ${formatMoney(booking.amountCents)}` }),
    el('p', { class: 'meta', text: `Booking reference: ${booking.reference}` }),
  ]);
  if (booking.status === 'paid') {
    const code = booking.ticketToken ?? booking.ticketCode;
    card.append(el('p', { class: 'ticket-code', text: code ? `Ticket code: ${code}` : 'Ticket code is not available from the API yet.' }));
  }
  if (booking.status === 'pending' || booking.status === 'paid') {
    const { previewButton, panel } = cancelPanel(booking);
    card.append(previewButton, panel);
  }
  return el('li', {}, [card]);
}

async function loadBookings(message) {
  status.textContent = 'Loading your bookings…';
  clear(list);
  try {
    const result = await myBookings();
    for (const booking of result.bookings) list.append(bookingCard(booking));
    status.textContent = message ?? (result.bookings.length ? `${result.bookings.length} booking(s)` : 'You have no bookings yet.');
  } catch (error) {
    status.textContent = `Could not load bookings: ${error.message}`;
  }
}

loadBookings();
