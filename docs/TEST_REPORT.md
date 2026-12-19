# Vega test report

Run date: 19 December 2026. Result: **161 of 161 automated checks pass** across 14 categories, covering the customer app and the console together. The full run takes about 6 minutes 40 seconds.

## How to run it

Run `./vega start`, then open the test runner's own site:

- http://localhost:8773/tests/ then press **Run all**, or
- http://localhost:8773/tests/?run to start at once, or
- `?run&only=Security,Load` for chosen categories, or
- `?run&only=Soak&soak=3600` for a one-hour soak.

The backend service has its own tests: `./vega test`.

The test runner is a separate site with private copies of the app and console and its own data. Running it does not touch the data of the app, console or backend you have open.

The suite drives the real app and the real console in two frames on the page. It backs up your saved demo data before the run and restores it afterwards.

## What this does and does not prove

Vega is a browser prototype. Its "backend" runs in the page and stores data in the browser. So:

- Functional results (smoke to UAT) are real: they exercise the same code a person would.
- Load, stress, spike and soak results measure the in-browser backbone: storage, rendering and timers in one tab. They say nothing about server capacity, because there are no servers.
- Security results cover what a web page can be tested for. There is no sign-in, network or server to attack.
- Usability results are rule-based checks. No real users were observed.
- Compatibility was run on one browser engine only (Chromium 156).

## Separate-site set-up

After the first run, the system was split into five projects on five ports: backend, desktop app, mobile app, console and test runner. Checked on 19 December 2026:

| Check | Result |
|---|---|
| Backend service tests (`./vega test`) | 17 of 17 pass: read, write, versions, refusal of a stale write, restart, damaged data file, allowed and refused sites, bad paths, oversized body, four parallel writers with no lost update |
| App site refuses console, services and repository files | Confirmed (404) |
| Console site refuses paths outside its folders | Confirmed (404) |
| Order placed on the app site (8771) appears on the console site (8772) | Confirmed, all 14 steps in order |
| Ticket raised on the app site appears on the console service desk | Confirmed |
| Account block and announcement set on the console site reach the app site | Confirmed: next order refused with the reason; both banners shown |
| Neither site keeps the firm's record in its own browser storage | Confirmed |
| Console keeps running while the backend restarts | Confirmed |
| Console cannot reach inside the embedded app | Confirmed (the browser blocks it) |
| Order on the mobile site (8774) shows on the desktop site (8771), and the reverse | Confirmed: cash and order book matched on both within about 3 seconds |
| Console lists each order with the site it came from | Confirmed: "Mobile app" and "Web app" |
| Mobile site shows the phone layout (bottom bar); desktop site shows the side menu | Confirmed |
| Full 161-check suite on the test runner's own site (8773) | 161 of 161 pass |

These separate-site checks were done by hand through the browser, once. They are not yet part of the automated suite, which runs the app and console in single-site mode.

## Results by category

| Category | Checks | Pass | What was covered |
|---|---|---|---|
| Smoke | 6 | 6 | All 49 files served; app and console start with no script errors; all 47 app screens and 58 console screens and tabs render; install files valid |
| Sanity | 4 | 4 | An order reaches the console; IPO, Help and DDPI are present; a withdrawal reaches the payout queue; a ticket reaches the desk |
| Unit | 44 | 44 | Margin plan with stock override and customer leverage; intraday cut-off rules; overall P&L adds up and every cost is attributed; Commodity lots, expiries, CTT, margin, delivery period and pre-expiry margin; fund NAV dates and cut-offs; FIFO sale with exit load and tax split; plan dates; mandate limits; charges per product; futures pricing, charges, margin and contract-value limit; MTF margin tiers and interest; each of the 7 central risk rules at and around its limit (16 cases); audit chain; journey log; IDs; surveillance de-duplication; suitability rules; permission matrix; export escaping; settlement date |
| Integration | 32 | 32 | Manual and timed square-off with fee booked on both sides; margin warning then square-off, and a free customer rule acting first; margin plan changed from the console, approval for loosening, shortfall call and close, desk square-off run; intraday converted to delivery and P&L agreeing between app and console; Commodity gate, MCX routing, desk view, delivery-period block and segment switch; fund purchase through to allotment and tracker; SWP, STP and cross-fund-house rule; mandate, XSIP, bounced debit and three-miss cancellation; desk rejection returning money and units; stock SIP from the SIP engine; order path across 8 systems in order; futures gate, lot check, entry, console view, exit and rollover; funds and RMS rejections; T-PIN and DDPI; payout approve and reject; ticket round trip; block and two-person restore; scrip restriction; incident mode; call-and-trade; square-off; goodwill credit; announcement; IPO bid to allotment; paper trades stay local; reconciliation after all of it |
| System | 5 | 5 | A new customer's whole lifecycle through real screen clicks: first run, pay-in, buy, track, blocked sale, DDPI, sale, withdrawal, then the same story checked in the console |
| Regression | 10 | 10 | Every defect fixed earlier: F&O tour gate, Home sign, MTF short sale, MTF interest on exit, notification loop, lost console changes, order source, guide coverage, phone overflow, rejection next steps |
| UAT | 11 | 11 | One acceptance statement per role: investor, trader, customer, service agent, risk analyst, operations, compliance, sales, management, product owner |
| Load | 4 | 4 | 300 orders through the full pipeline; console and app render times with a full book; storage use |
| Stress | 4 | 4 | 1,000 further orders past every list limit; storage full; a 200,000-character message; 300 tickets and 300 withdrawals |
| Spike | 3 | 3 | 150 orders at once with 19 console rule changes in between; 40 withdrawals in one instant; 500 taps in a burst |
| Soak | 3 | 3 | 1,800 market ticks (30 minutes compressed); every screen opened five times; 75 seconds of real time with steady orders |
| Security | 13 | 13 | Hostile text in 3 directions; content security policy; no third-party requests; source scan; role restrictions including direct calls; two-person rule; data masking; audit tampering; customer guardrails; link safety |
| Usability | 10 | 10 | Tap sizes on a phone; field labels; icon-button names; screen titles; Escape closes dialogs; contrast in both themes; plain refusal messages; taps to order; empty-screen guidance |
| Compatibility | 12 | 12 | App at phone, tablet, laptop and large monitor; console at desktop, small laptop and tablet; both themes; no cross-tab channel; damaged or older saved data; language features used |

## Measured figures

| Measure | Result | Budget |
|---|---|---|
| Time per order, full pipeline (300 orders) | mean 3.6 ms, 95th percentile 6.1 ms, slowest 19.1 ms | 95th percentile under 250 ms |
| Throughput in one tab | 279 orders a second | none set |
| Time per order under stress (1,000 more) | 95th percentile 7.6 ms | under 400 ms |
| Slowest console screen with a full book | 27 ms (order book) | under 400 ms |
| Slowest app screen with a full book | 12 ms (Funds) | under 300 ms |
| Storage used after 1,300 orders | about 1,006 KB | under 3,500 KB (browser limit about 5,000 KB) |
| Spike: 150 orders plus 19 rule changes | 0.30 s; none lost; screen responsive 136 ms later | none lost |
| Spike: 40 withdrawals | all cleared 13.2 s later (12 s is the built-in checking delay) | all cleared |
| 500 taps | 2 storage writes | 3 or fewer |
| Soak: app page size over 1,800 ticks | 736 elements before and after | no growth |
| Soak: page size over five passes of every screen | identical on every pass | no growth |
| Real-time soak, 75 s | 32 of 32 orders; heartbeat never older than 3.0 s | under 9 s |
| Phone controls under the 24 px minimum | 1 of 261 (the "All positions" text link on MTF, 17 px high) | under 3% |
| Phone controls under the 44 px comfortable size | 163 of 261 | noted, not enforced |
| Lowest text contrast | 3.2:1 (gain figures, light theme; large bold text needs 3:1) | met |

## Defects found by this testing and fixed

| # | Found by | Defect | Fix |
|---|---|---|---|
| 1 | Unit | Settlement date was worked out in UTC, so a trade made after midnight India time could show a weekend date | Dates now use the local calendar |
| 2 | Spike | Taps recorded in one batch were stored in reverse order, so the behaviour timeline showed them backwards | Batch order corrected |
| 3 | Stress | When browser storage was full, the order placed at that moment was accepted but dropped from the firm's record on the next write | The backbone keeps unsaved state in memory and retries |
| 4 | Stress | Ticket, payout, request, approval and note lists had no upper limit | Limits added |
| 5 | Stress | Very long unbroken text could push a conversation sideways | Long text now wraps |
| 6 | Usability | Main button text in the dark theme had 3.2:1 contrast (needs 4.5:1) | Now 6.0:1 |
| 7 | Usability | Toggle switches had no spoken name for screen readers | Names added |
| 8 | Usability | Two dropdowns had no label (language in the app; scrip to restrict in the console) | Labels added |
| 9 | Usability | The Watchlist screen had no title | Title added for assistive technology |
| 10 | Usability | Small buttons and pills on a phone were 26 px high | Raised to 30 px; switches raised to the 24 px minimum |

Defects found and fixed during the build, before this suite, are kept as regression checks: the notification loop, console changes lost while the app was writing, and the F&O tour gate.

## Not covered

- **Server capacity.** Concurrent users, database load, network latency and failover cannot be tested without servers.
- **A long soak.** The real-time soak ran for 75 seconds. A multi-hour run was not done.
- **Other browsers and real devices.** Safari, Firefox, Samsung Internet and physical phones were not run. Open `/tests/` in each to cover them.
- **Real storage exhaustion.** This browser allowed more than 15 MB, so the storage-full condition was injected as an error.
- **Authentication and server-side security.** There is no sign-in. Permissions are checked in the page and anyone with the browser can edit stored data. No penetration test, dependency scan or third-party audit was done.
- **Real users.** No customer or staff member outside the build has used the product. Task time, comprehension and trust need sessions with 5 to 8 customers and 3 to 5 staff per role.
- **Screen readers and keyboard-only use** were not walked through by a person.
- **Automated tests of the separate-site mode.** The 161 checks run in single-site mode. The link through the backend service was verified by hand and by the service's own 17 tests.
- **Heavy load through the backend service.** Each action sends the whole record to the service; this was not load-tested.
