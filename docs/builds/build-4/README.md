# Event Ticketing and Booking

Group capstone for the DSA Academy software development program. Organizers
publish events, attendees book and pay for tickets (mock payment), and staff
check people in. Plain JavaScript, Node 22.13 or newer, no outside packages.

## Run it

    node --version
    npm start
    npm test

The server runs on http://localhost:3000. On Windows PowerShell use
`npm.cmd test` if scripts are blocked.

## Build 4: the API

Data is kept in memory, so it is lost when the server stops. There is no login
yet, so the caller sends an `x-user-id` header. Every error comes back as
`{"error":{"code":"...","message":"..."}}`.

The calls are in docs/api-examples.md, with a curl example for each one.

## Folders

- src/domain: the booking and search rules
- src/services: business logic
- src/repositories: where the data is kept
- src/http: router, routes and server
- test: automated tests
- docs: architecture, API examples, AI log

## Contributors

Build 4: [github user name - Ciphersquire-Tech | Joy Ebube Iwedike]


