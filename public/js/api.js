// All browser data requests go through this module.
import { clearSession, getToken, readSession, saveSession } from './session.js';

function apiError(status, code, message) {
  return Object.assign(new Error(message), { status, code });
}

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = new Headers();
  const bearer = token ?? getToken();
  if (bearer) headers.set('authorization', `Bearer ${bearer}`);
  if (body !== undefined) headers.set('content-type', 'application/json');

  const response = await fetch(path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  let payload = {};
  try {
    payload = await response.json();
  } catch {
    payload = {};
  }
  if (!response.ok) {
    const code = payload?.error?.code ?? 'REQUEST_FAILED';
    const message = payload?.error?.message ?? `Request failed (${response.status})`;
    if (code === 'UNAUTHENTICATED') {
      clearSession();
      if (window.location.pathname !== '/login.html') window.location.assign('/login.html');
    }
    throw apiError(response.status, code, message);
  }
  return payload;
}

function rememberAuth(result) {
  if (result?.token && result?.user) saveSession(result);
  return result;
}

export async function signup(details) {
  return rememberAuth(await request('/api/auth/signup', { method: 'POST', body: details }));
}

export async function login(credentials) {
  return rememberAuth(await request('/api/auth/login', { method: 'POST', body: credentials }));
}

export async function me() {
  const user = await request('/api/auth/me');
  const current = readSession();
  if (current) saveSession({ token: current.token, user });
  return user;
}

export async function listEvents({ q, city, from, to, maxPriceCents, onlyAvailable, sort, limit = 100, offset = 0 } = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries({ q, city, from, to, maxPriceCents, onlyAvailable: onlyAvailable ? 'true' : undefined, sort, limit, offset })) {
    if (value !== undefined && value !== '') query.set(key, String(value));
  }
  return request(`/api/events?${query.toString()}`);
}

export async function getEvent(id) {
  return request(`/api/events/${encodeURIComponent(id)}`);
}

export async function createBooking({ tierId, quantity }) {
  return request('/api/bookings', { method: 'POST', body: { tierId, quantity } });
}

export async function pay(reference, paymentToken) {
  return request(`/api/bookings/${encodeURIComponent(reference)}/pay`, {
    method: 'POST',
    body: { paymentToken },
  });
}

export async function myBookings() {
  return request('/api/bookings');
}

export async function cancelBooking(reference) {
  return request(`/api/bookings/${encodeURIComponent(reference)}/cancel`, { method: 'POST' });
}

export async function refundPreview(reference) {
  return request(`/api/bookings/${encodeURIComponent(reference)}/refund-preview`);
}

export async function createEvent(details) {
  return request('/api/events', { method: 'POST', body: details });
}

export async function addTier(eventId, details) {
  return request(`/api/events/${encodeURIComponent(eventId)}/tiers`, { method: 'POST', body: details });
}

export async function publishEvent(eventId) {
  return request(`/api/events/${encodeURIComponent(eventId)}/publish`, { method: 'POST' });
}

export async function unpublishEvent(eventId) {
  return request(`/api/events/${encodeURIComponent(eventId)}/unpublish`, { method: 'POST' });
}

export async function myEvents() {
  return request('/api/my/events');
}

// Keep the existing staff page behind the same API seam.
export async function checkInTicket({ eventId, ticketToken, staffToken }) {
  return request('/api/checkin', {
    method: 'POST',
    token: staffToken,
    body: { eventId, ticketToken },
  });
}
