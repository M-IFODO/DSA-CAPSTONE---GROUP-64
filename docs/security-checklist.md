# Security checklist

- [ ] Keep `AUTH_SECRET` and `TICKET_SECRET` separate, set them outside source control, and never commit a populated `.env` file.
- [ ] Keep login and ticket codes free of names and email addresses; ticket tokens contain only a booking reference and issue time.
- [ ] Require a valid staff token for check-in; reject edited, wrong-event, cancelled, refunded, and already-used tickets.
- [ ] Change `paid` to `checked_in` with one conditional database update so concurrent scans cannot admit the same ticket twice.
- [ ] Limit login and check-in attempts by the connecting IP address.
- [ ] Send a Content Security Policy without inline scripts, `X-Content-Type-Options: nosniff`, and a Referrer Policy on every response.
- [ ] Keep money in whole cents and use server-side booking and payment records as the source of truth.
- [ ] Run `npm test` locally and through GitHub Actions for every push and pull request.
- [ ] Use HTTPS in production so bearer tokens and ticket codes are protected in transit.
