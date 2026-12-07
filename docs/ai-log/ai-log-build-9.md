# Build 9 AI log

## Build 9

- **What I asked:** I asked for Build 9 in three small batches: ticket tokens and check-in time, staff check-in, then security, the check-in page, CI and a checklist.
- **What came back:** An AI tool wrote the first draft for `src/lib/ticketToken.js`, `src/services/checkinService.js`, `src/repositories/sqlite.js`, `src/repositories/memory.js`, `src/db/schema.sql`, `src/http/routes.js`, `src/http/app.js`, `src/http/securityHeaders.js`, `src/lib/rateLimit.js`, the check-in page, tests and `.github/workflows/ci.yml`. I read the output after each batch.
- **What was wrong and what I fixed:** The first check-in path read the booking before updating it, so I changed it to use one conditional database update. The docs page had an inline script, so I moved it to a JS file. There was no `public/js/qr.js` or my-tickets page, so I did not make a QR encoder.
- **What I checked myself:** I ran `npm.cmd test` and got 272 passes and 0 failures. I reran the simultaneous scan test and got 1 pass and 0 failures. I did not try the pages by hand in a browser.
