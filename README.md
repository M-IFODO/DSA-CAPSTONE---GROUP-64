# DSA Capstone Project — Group 64

## Project Overview

This repository contains the original implementation of the Group 64 Capstone Project.
The project will be developed collaboratively by eight group members using the nine-build milestone structure provided by the programme.

## Development Approach

- Each member is responsible for their assigned build.
- All work must be reviewed and understood by its contributor.
- AI tools may be used as learning and development assistants.
- All contributions must be tested and documented.
- Development must follow the agreed GitHub branching workflow.

## Build 3

`docs/architecture.md` explains how the parts of the app fit together.
It has a layers diagram, a data model diagram and a booking life cycle diagram.
The booking state machine, router and server were already in the project.
The server's `GET /health` route answers `{"status":"ok"}`.

## Build 5

Event and booking data now use SQLite.
An atomic seat update stops two bookings from taking the last ticket.
Start the app with `npm start`.
Run the tests with `npm test`.
Add sample data with `npm run seed`.
Run the last-seat demo with `npm run oversell`.
The database file is `data/ticketing.db` and is not committed.

## Build 6

This is an event ticket site made with plain HTML, CSS and JavaScript.
It shows mock events and lets people search, choose tickets and try checkout.
The sample events are in `public/js/mockData.js` and page data goes through `public/js/api.js`.
Start it with `npm start`.
Open `http://localhost:3000`.

## Build 7

The website can sign in to the API and show pages for each account role.
Set `AUTH_SECRET` and `TICKET_SECRET` in your terminal before starting:
`$env:AUTH_SECRET="your-auth-secret"` and `$env:TICKET_SECRET="your-ticket-secret"`.
Then run `npm start` and open `http://localhost:3000`.
Use `npm run create-user -- name email password organizer` to make an organizer,
or replace `organizer` with `staff` to make a staff account.
Attendees can book tickets and see their bookings; organizers manage events;
staff check tickets in. Public sign-up makes attendee accounts only.

## Build 9

Copy `.env.example` to `.env` and set separate `AUTH_SECRET` and `TICKET_SECRET` values. Start with `node --env-file=.env src/server.js`; `.env` is ignored by Git.
Run the tests with `npm test` (on Windows, use `npm.cmd test`).
Staff paste their login token, event ID and ticket code at `/checkin.html`; the server checks the token, payment and event.
One scan checks the ticket in; another scan is refused and shows the first check-in time.
There is no my-tickets page or `public/js/qr.js` yet, so this build does not show a QR code.

## Project Structure

- docs/ — Project documentation and build requirements.
- src/ — Application source code.
- scripts/ — Development and utility scripts.
- test/ — Automated tests.

## Collaboration

Contributions must be made through individual build branches and pull requests.
Direct pushes to main are not permitted.

## Hero Photo Credit

Hero photo: "[A musician singing and playing guitar on stage at an outdoor festival]" by [PeopleImages] on Pexels ([http://195.154.178.81/DATA/i_collage/pi/shoots/782675.jpg]).
Quality increased with an AI upscaling tool.
