import { randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { createAppServer } from './http/app.js';
import { Router } from './http/router.js';
import { registerApiRoutes } from './http/routes.js';
import { createMockPaymentGateway } from './lib/mockPaymentGateway.js';
import { createSqliteRepository } from './repositories/sqlite.js';
import { createBookingService } from './services/bookingService.js';
import { createEventService } from './services/eventService.js';
import { AUTH_SECRET, DATABASE_PATH, PORT } from './config.js';
import { createAuthService } from './services/authService.js';
import { createClock } from './lib/clock.js';
import { createWaitlistService } from './services/waitlistService.js';
import { createSeatService } from './services/seatService.js';
import { createMaintenanceJob } from './jobs/maintenance.js';
import { createCheckinService } from './services/checkinService.js';

// The one place where the layers are wired together. Tests call this too, and
// can pass in their own repository or payment gateway. With no repository, it
// uses an empty SQLite database in memory.
export function createTicketingServer({
  repository = createSqliteRepository(),
  paymentGateway = createMockPaymentGateway(),
  // The secret that signs login tokens. Tests pass their own.
  authSecret = AUTH_SECRET ?? randomBytes(32).toString('hex'),
  now = () => new Date(),
  holdDurationMs = 15 * 60 * 1000,
  offerDurationMs = 15 * 60 * 1000,
} = {}) {
  const clock = createClock(now);
  const eventService = createEventService({ repository });
  const waitlistService = createWaitlistService({repository,clock,offerDurationMs});
  const seatService = createSeatService({repository,waitlistService});
  const bookingService = createBookingService({ repository, paymentGateway, now, seatService, holdDurationMs });
  const checkinService = createCheckinService({ repository, now });
  const authService = createAuthService({ repository, authSecret });
  const maintenance = createMaintenanceJob({repository,seatService,waitlistService,clock,holdDurationMs});
  const router = registerApiRoutes(new Router(), { eventService, bookingService, waitlistService, authService, checkinService, authSecret, now });
  const server = createAppServer({ router });
  server.runMaintenance = maintenance;
  return server;
}

// The real server keeps its data in a SQLite file, so it survives a restart.
export function startServer(port = PORT, databasePath = DATABASE_PATH) {
  const repository = createSqliteRepository({ path: databasePath });
  const server = createTicketingServer({ repository });
  const maintenanceTimer = setInterval(() => server.runMaintenance().catch((error) => console.error('Maintenance job failed:', error)), 60_000);
  maintenanceTimer.unref?.();
  server.once('close', () => clearInterval(maintenanceTimer));
  server.on('close', () => repository.close());
  server.listen(port, () => {
    console.log(`Event ticketing server listening on port ${port}`);
    console.log(`Data is stored in ${databasePath}`);
    if (!AUTH_SECRET) console.log('AUTH_SECRET is not set: logins end when the server restarts.');
  });

  const shutDown = () => server.close(() => process.exit(0));
  process.once('SIGINT', shutDown);
  process.once('SIGTERM', shutDown);
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startServer();
}
