# DSA Capstone Project — Group 64

## Project Overview

This repository contains the Group 64 implementation of the DSA capstone
project, an event ticketing and booking platform built over nine Builds by
six group members.

## Development Approach

- Each member is responsible for their assigned build.
- All work must be reviewed and understood by its contributor.
- AI tools may be used as learning and development assistants.
- All contributions must be tested and documented.
- Development must follow the agreed GitHub branching workflow.

## Builds 1–9

### Build 1: Domain rules

The first build adds events, ticket tiers, booking and cancellation rules, seat availability, a FIFO waitlist and booking-reference lookup. It runs in the terminal without a server or database.

### Build 2: Search and tests

The second build adds event search, filtering and sorting, plus the user-story backlog and automated tests. Sorting uses the project's merge-sort implementation.

### Build 3: Architecture and server

The architecture diagrams are in `docs/architecture.md`; the booking state machine, router and server skeleton were already present. `GET /health` answers `{"status":"ok"}`.

### Build 4: HTTP API

The API connects routes to event and booking services, an in-memory repository and a mock payment gateway. The example requests are in `docs/api-examples.md`.

### Build 5: SQLite

Event and booking data are stored in SQLite at `data/ticketing.db` and persist when the server restarts. A single atomic seat update prevents two bookings from taking the last ticket.

### Build 6: Website

The site uses plain HTML, CSS and JavaScript for browsing, filtering, event details, ticket choice, checkout and mock payment. The website now reads through `public/js/api.js`; `public/js/mockData.js` remains in the repo but is not used by the live API client.

### Build 7: Login and roles

The website connects to the real API and has sign-in, attendee tickets and organizer pages. Public sign-up always creates an attendee; organizer and staff accounts are created with `node scripts/create-user.js name email password role`.

### Build 8: Refunds and waitlists

The API applies the timed refund policy, releases seats safely, creates timed waitlist offers and expires unpaid bookings. The website previews refunds, but does not yet show a Join waitlist button on sold-out tiers or waitlist offers with an Accept button; the API supports those waitlist features.

### Build 9: Check-in and security

The API has signed ticket-token verification, staff check-in, security headers, rate limits and a CI workflow. **The API does not yet return a ticket code for the website to show, and `public/js/qr.js` is not present, so the site cannot display a scannable QR code yet.**

## Run the app and tests

Use Node 22 or newer. The secrets are not issued by the project: generate them locally with Node's built-in crypto command. Run it twice and use a different value each time:

```powershell
node --input-type=module -e "import { randomBytes } from 'node:crypto'; console.log(randomBytes(32).toString('hex'))"
```

Copy the first result into `AUTH_SECRET`, then run the command again and copy the second result into `TICKET_SECRET`. Set them in the same PowerShell window before starting:

```powershell
$env:AUTH_SECRET = "paste-first-value-here"
$env:TICKET_SECRET = "paste-second-value-here"
npm.cmd start
```

`AUTH_SECRET` signs login tokens; `TICKET_SECRET` is separate and is used for ticket tokens. Keep the values private and out of Git; `.env` is ignored. The `npm start` command uses environment variables from that PowerShell window and does not load `.env` by itself. Open `http://localhost:3000` after the server starts.

Run tests with `npm test` (Windows PowerShell: `npm.cmd test`).

To seed an empty database with the four sample events, stop the server and run `node scripts/seed.js 0`; it will not add those events if the database already contains events.

Run the last-seat demonstration with `node scripts/oversell-demo.js`.

## Use the API directly

The browser is one client of the API; you can also call the endpoints with `curl.exe`, Postman or another HTTP client. `GET /api/events` is public and returns an `events` list with paging details.

To book directly, first sign up or log in as an attendee and copy the bearer token from the response. Get a `tierId` from an event, then use:

```powershell
curl.exe -X POST http://localhost:3000/api/bookings `
  -H 'Authorization: Bearer YOUR_ATTENDEE_TOKEN' `
  -H 'Content-Type: application/json' `
  -d '{"tierId":"YOUR_TIER_ID","quantity":1}'
```

Copy the booking `reference` from the response and pay with the same token:

```powershell
curl.exe -X POST http://localhost:3000/api/bookings/YOUR_BOOKING_REFERENCE/pay `
  -H 'Authorization: Bearer YOUR_ATTENDEE_TOKEN' `
  -H 'Content-Type: application/json' `
  -d '{"paymentToken":"tok_success"}'
```

`tok_success` and `tok_declined` are test tokens for the mock payment gateway; this project does not charge real cards.

Organizers use their own bearer token to create and publish events. Staff use theirs for check-in. The server checks each role, so changing or hiding a website link does not grant API access. More endpoint examples are in `docs/api-examples.md`.

## Project Structure

- docs/ — Project documentation and build requirements.
- src/ — Application source code.
- scripts/ — Development and utility scripts.
- test/ — Automated tests.

## Collaboration

Contributions must be made through individual build branches and pull requests.
Direct pushes to main are not permitted.

## Hero Photo Credit

Hero photo: "Music Festival, Stage - Performance Space, Outdoors, Day, Crowd of People" by PeoplesImage on iStock ([photo page](https://www.istockphoto.com/photo/put-your-hands-together-gm510012671-46778076?utm_source=pexels&utm_medium=affiliate&utm_campaign=sponsored_photo&utm_content=srp_inline_media&utm_term=music%20festival%2C%20stage%20-%20performance%20space%2C%20outdoors%2C%20day%2C%20crowd%20of%20people)).
Quality increased with an AI upscaling tool.

## Contributors

- Ifeanyi Njoku: Build 1
- Davidson Orji: Build 2
- Joy Ebube Iwedike: Build 4
- Akasawua Prosper Godspower: Build 7
- Edekere Peculiar Oluwadarasimi: Build 8
- M. IFODO (team lead): Builds 3, 5, 6 and 9, and merging all Builds

## How we used AI

We used an AI coding tool to speed up the work and to catch mistakes
early. It drafted code and documents in small steps. We reviewed and
tested every draft of code, fixed what was wrong, and rewrote the text in our own
words. The details for each Build are in docs/ai-log.md.
