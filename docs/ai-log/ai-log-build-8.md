## Build 8

### Prompt 1: refund foundations
- **What I asked:** Add an injectable clock, the pure time-based refund calculation, paid-booking refunds, and protection against releasing seats twice.
- **What came back:** `src/lib/clock.js`, `src/domain/refundPolicy.js`, an idempotent mock refund operation, and compare-and-set booking status updates in both repositories.
- **What was wrong (or "nothing"):** The first generated edit contained literal newline escape characters in two JavaScript files; caught with `node --check` and corrected before continuing. The first cancellation test still described the old Build 7 rule, so it was updated to assert the Build 8 refund behavior.
- **Rules I was unsure about:** A cancellation inside the two-day window still marks a paid booking `refunded` with a refund amount of zero, because the seats are released but no money is returned. The current mock gateway is idempotent by booking reference.

### Prompt 2: finish Build 8 integration
- **What I asked:** Complete FIFO timed waitlist offers, expired unpaid booking maintenance, API routes, and the attendee screens; test the work.
- **What came back:** Added repository support for atomic booking status/seat release, waitlist entries and reserved offers; added the waitlist and maintenance services, API endpoints, UI controls, and focused tests.
- **What was wrong (or "nothing"):** The initial maintenance test expected a booking ID from the public booking response, which intentionally hides it. The assertion was changed to verify the result and stored status. The first full Build 8 run had three failures (the zero-cent refund expectation and that test assertion); all were corrected.
- **Verification:** `npm.cmd test` passed all 209 tests, including both repository implementations, refund boundaries, repeat/concurrent cancellation, waitlist order/hold/expiry/pass-on/acceptance, and unpaid hold expiry.
- **Not completed:** The instructor's `docs/debugging-exercise.md` was not supplied, so its write-up could not be completed without inventing the exercise.