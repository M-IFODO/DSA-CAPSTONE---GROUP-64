import { createHmac, timingSafeEqual } from 'node:crypto';

function ticketSecret() {
  const secret = process.env.TICKET_SECRET;
  if (typeof secret !== 'string' || secret.length === 0) {
    throw new Error('TICKET_SECRET is required to sign or verify ticket tokens');
  }
  return secret;
}

function signature(payload, secret) {
  return createHmac('sha256', secret).update(payload).digest();
}

export function signTicketToken(reference, { now = Date.now } = {}) {
  const secret = ticketSecret();
  if (typeof reference !== 'string' || reference.trim() === '') {
    throw new TypeError('Ticket reference must be a non-empty string');
  }
  const payload = Buffer.from(JSON.stringify({ reference, iat: Math.floor(now() / 1000) })).toString('base64url');
  const signed = signature(payload, secret).toString('base64url');
  return `${payload}.${signed}`;
}

export function verifyTicketToken(token, { now = Date.now } = {}) {
  const secret = ticketSecret();
  if (typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, encodedSignature] = parts;

  try {
    const expected = signature(payload, secret);
    const actual = Buffer.from(encodedSignature, 'base64url');
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;

    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    const keys = Object.keys(claims).sort();
    if (
      keys.length !== 2 || keys[0] !== 'iat' || keys[1] !== 'reference' ||
      typeof claims.reference !== 'string' || claims.reference.trim() === '' ||
      !Number.isSafeInteger(claims.iat) || claims.iat > Math.floor(now() / 1000)
    ) return null;
    return claims;
  } catch {
    return null;
  }
}
