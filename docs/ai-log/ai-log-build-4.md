# Build 4 AI log

## Prompt 1: Build 4 prompt (docs/builds/build-4/README.md)

- **What I asked:** I used the Build 4 prompt as the checklist and started from the reference code I was given. I asked the AI to help me strip out everything that belongs to later builds (SQLite, login, tokens, OpenAPI) so only the in-memory API was left, and to explain each file I had to change.
- **What came back:** Rewritten `routes.js` and `server.js` that read the caller from the `x-user-id` header and use the memory repository, plus a list of the test changes to make.
- **What was wrong (or "nothing"):**
  - After I deleted the extra files, `routes.js` still imported `guards.js`, so the whole API test file crashed on load.
  - Two web server tests returned 404 because I had emptied `public/`. I added a placeholder `index.html`.
  - The first test fix I made replaced the whole of `httpApp.test.js` instead of one test, so the file broke (`it is not defined`). I pasted the full file back.
  - The API tests were written for login tokens. I changed them to send `x-user-id` and removed the tests that only made sense with login.
  - Result: 90 tests pass, 0 fail.
- **What I checked myself:** [pay twice charges once / declined card keeps the booking pending / someone else's booking gives FORBIDDEN / errors always have the same shape. Write which ones you actually tried and what you saw.]
- **Rules I was unsure about:** [for example: 403 or 404 when someone pays another person's booking.]
- **Known gap on purpose:** two bookings at the same moment can both take the last seat. That is Build 5's job.

## Prompt 2:

- **What I asked:** The Build 4 prompt: an in-memory repository, event and booking services, a mock payment gateway, the API routes, `docs/api-examples.md` and API tests that start the real server.
- **What came back:** `src/repositories/memory.js`, `src/services/eventService.js`, `src/services/bookingService.js`, `src/lib/mockPaymentGateway.js`, `src/http/routes.js`, wiring in `src/server.js`, an error-code-to-status map in `src/http/app.js`, `docs/api-examples.md` and `test/api.test.js`.
- **What was wrong (or "nothing"):** In the Build 3 code, every DomainError came back as 400, so `SOLD_OUT` and `NOT_FOUND` would have had the wrong status; added one code-to-status map in `app.js`. The validation helpers lived privately inside `inventory.js`, so reusing them meant moving them to `src/domain/validation.js` rather than copying. Known gap left on purpose: two bookings at the same moment can both take the last seat (Build 5). _(My own review: add what you find when you read the code.)_
- **Rules I was unsure about:** whether `venue` is required (kept optional, as in Build 2); whether a stranger paying someone else's booking should get 403 or 404 (chose 403 `FORBIDDEN`); added `unpublish`, `GET /api/events/:id` and `GET /api/bookings/:reference`, which the prompt did not list but S04 and the curl examples need.
