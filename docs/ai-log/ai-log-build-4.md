## Build 4

### Prompt 1: Build 4 prompt (docs/build-4.md)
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