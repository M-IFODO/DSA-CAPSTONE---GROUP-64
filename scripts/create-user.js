import { DATABASE_PATH } from '../src/config.js';
import { openDatabase } from '../src/db/connection.js';
import { createSqliteRepository } from '../src/repositories/sqlite.js';
import { createUser } from './lib/createUser.js';

const [name, email, password, role, ...extra] = process.argv.slice(2);
if (!name || !email || !password || !['organizer', 'staff'].includes(role) || extra.length) {
  console.error('Usage: node scripts/create-user.js name email password organizer|staff');
  process.exitCode = 1;
} else {
  const repository = createSqliteRepository({ db: openDatabase(DATABASE_PATH) });
  try {
    const user = await createUser(repository, { name, email, password, role });
    console.log(`Created ${user.role} account for ${user.email}.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    repository.close();
  }
}
