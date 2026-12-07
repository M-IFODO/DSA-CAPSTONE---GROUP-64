# Build 5 AI log

## Build 5

### Prompt 1: move to SQLite and reproduce the problem (docs/builds/build-5/README.md)
- **What I asked:** `src/db/schema.sql` and `src/db/connection.js` on `node:sqlite`, a SQLite repository with the same methods as `memory.js`, `scripts/seed.js`, and `scripts/oversell-demo.js` firing 50 bookings at the last seat with `Promise.all`.
- **What came back:** The schema (users, events, ticket_tiers, bookings with PRIMARY KEY, FOREIGN KEY, UNIQUE and CHECK, including `CHECK (sold >= 0 AND sold <= capacity)`), `src/repositories/sqlite.js` with prepared `?` statements, the seed and oversell scripts, and `seed`/`oversell` in `package.json`.
- **What was wrong (or "nothing"):** The CHECK on `sold` did **not** catch the bug: every racing request saved `sold = 9 + 1 = 10`, so the column looked right while 50 bookings existed for 1 seat (a lost update). The demo had to count rows in `bookings`, not just read `sold`. SQLite also ignores FOREIGN KEY unless `PRAGMA foreign_keys = ON` is set on every connection. There is no signup yet, so bookings would fail their FOREIGN KEY on `users`; the repository inserts a bare user row the first time an id is seen (`INSERT OR IGNORE`).
- **Rules I was unsure about:** whether `users` should exist before Build 7 (kept it, with name, email and role empty for now).

### Prompt 2: fix it
- **What I asked:** Reserve seats with one atomic UPDATE and use the changed-row count; add `test/oversell.test.js`; show the demo before and after.
- **What came back:** `reserveSeats` and `releaseSeats` in both repositories, `bookingService.book` using `reserveSeats` instead of read-check-write, `cancel` using `releaseSeats`, and the oversell test. Demo before: 50 succeeded, 59 bookings for 10 seats. After: 1 succeeded, 49 `SOLD_OUT`, 10 bookings for 10 seats.
- **Why a lock variable or a second check does not work:** A second check reads the same stale number, because every request can read before any of them writes; checking twice only makes the gap smaller, not gone. A lock variable lives in one Node process, so a second server process (or a script writing to the same database) never sees it, and a forgotten unlock after an error blocks every later booking.
- **What was wrong (or "nothing"):** If saving the booking failed after the seat was taken, the seat stayed taken forever; added a `releaseSeats` in a `catch`. I checked that the test fails without the fix by putting the Build 4 lines back: all 4 oversell tests failed, then passed again with the fix. Known gap for Build 8: two cancel requests at the same moment could both pass the status check (refunds must release seats exactly once).


### Build 5: test fixes from this session

#### Prompt 1: check the copied tests
- **What I asked:** Find why the tests failed after the SQLite files were copied in.
- **What came back:** I found copied tests in the wrong place, clock imports that did not match, and old API tests sending `x-user-id` when the server needed login tokens. I was also told that `eventSearch.js` lacked `summarizeEvent`, `config.js` lacked `AUTH_SECRET` and `DATABASE_PATH`, and a refund test used an old date.
- **What was wrong (or "nothing"):** I removed the extra copied tests, restored `clock.js`, removed the temporary clock file, and changed the API test to use tokens. I did not change the event search, config, or booking service in this session.

#### Prompt 2: fix the refund test date
- **What I asked:** Check the failed refund response and keep its event date in the future.
- **What came back:** The cancel response was `409 EVENT_STARTED` for both repositories. I set that test event to start 36 hours from now. The final run passed all 255 tests.
- **What was wrong (or "nothing"):** The old event date had passed.
- **What I checked myself:** I ran `npm.cmd test` to confirm there were no failures.
