const form = document.querySelector('#checkin-form');
const result = document.querySelector('#result');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  result.textContent = 'Checking ticket…';
  const fields = new FormData(form);

  try {
    const response = await fetch('/api/checkin', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${fields.get('staffToken')}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        eventId: fields.get('eventId'),
        ticketToken: fields.get('ticketToken'),
      }),
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error?.message ?? 'Check-in failed');
    result.textContent = `Admitted. Checked in at ${body.checkedInAt}.`;
  } catch (error) {
    result.textContent = error.message;
  }
});
