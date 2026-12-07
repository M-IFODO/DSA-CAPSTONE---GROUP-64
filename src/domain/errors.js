export class DomainError extends Error {
  static codes = Object.freeze([
    'VALIDATION',
    'NOT_FOUND',
    'SOLD_OUT',
    'INVALID_STATE',
    'NOT_SOLD_OUT',
    'INVALID_TICKET',
    'DUPLICATE_SCAN',
    'RATE_LIMITED',
  ]);

  constructor(code, message, details = {}) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
    this.details = details;
  }
}
