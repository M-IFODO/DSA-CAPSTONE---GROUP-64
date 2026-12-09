## Build 1

### Prompt 1: Event ticketing domain logic and booking
- **What I asked:** Implement Pair 1's event, ticket inventory, booking, cancellation, availability, FIFO waitlist, demo, benchmark, and tests.
- **What came back:** Added the in-memory inventory and booking operations, cancellation and availability lookup, FIFO waitlist queue, demo, lookup benchmark, and focused tests. Pair 1's tests passed (16/16); the demo showed the sold-out refusal, cancellation, and next waitlisted person. The benchmark measured `Map.get` about 14,270x faster than `Array.find` in that run.
- **What was wrong (or "nothing"):** The full test run also picked up other existing tests that import project modules not present in the checkout, so the complete suite did not pass; Pair 1's focused tests passed.