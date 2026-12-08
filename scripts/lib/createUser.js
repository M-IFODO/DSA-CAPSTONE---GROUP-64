import { hashPassword } from '../../src/lib/password.js';
import { newId } from '../../src/domain/ids.js';
import { DomainError } from '../../src/domain/errors.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function createUser(repository, { name, email, password, role }) {
  const cleanName = typeof name === 'string' ? name.trim() : '';
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!cleanName || cleanName.length > 100) throw new DomainError('VALIDATION', 'name must be 1 to 100 characters');
  if (cleanEmail.length > 254 || !EMAIL.test(cleanEmail)) throw new DomainError('VALIDATION', 'email must be a valid address');
  if (typeof password !== 'string' || password.length < 8 || password.length > 200) {
    throw new DomainError('VALIDATION', 'password must be 8 to 200 characters');
  }
  if (!['attendee', 'organizer', 'staff'].includes(role)) throw new DomainError('VALIDATION', 'role must be attendee, organizer or staff');
  if (await repository.findUserByEmail(cleanEmail)) throw new DomainError('EMAIL_TAKEN', 'That email is already registered');

  const user = {
    id: newId(),
    name: cleanName,
    email: cleanEmail,
    role,
    passwordHash: await hashPassword(password),
  };
  await repository.insertUser(user);
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}
