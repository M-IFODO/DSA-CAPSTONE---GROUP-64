import { checkInTicket } from '../api.js';

const form = document.querySelector('#checkin-form');
const result = document.querySelector('#result');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  result.textContent = 'Checking ticket…';
  const fields = new FormData(form);

  try {
    const body = await checkInTicket({
        eventId: fields.get('eventId'),
        ticketToken: fields.get('ticketToken'),
        staffToken: fields.get('staffToken'),
    });
    result.textContent = `Admitted. Checked in at ${body.checkedInAt}.`;
  } catch (error) {
    result.textContent = error.message;
  }
});
