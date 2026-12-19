# Vega — broking app prototype

A working, front-end-only prototype of a retail broking app for India. It runs on simulated market data with a demo account; no real orders are placed.

## Run it

Vega is five separate projects. Each has its own Python environment (`services/<name>/.venv`) and its own localhost port. Nothing to install beyond Python 3.

```bash
./vega setup
```

```bash
./vega start
```

| Project | Address | What it is |
|---|---|---|
| Backend service | http://localhost:8770/health | Holds the firm's record and the customer's account; the only thing the others share |
| Customer desktop app | http://localhost:8771/ | The app for a computer browser |
| Customer mobile app | http://localhost:8774/mobile/ | The phone app: in a phone frame on a computer, full screen on a phone |
| Internal console | http://localhost:8772/ | CRM, service, risk, operations, back office |
| Test runner | http://localhost:8773/tests/ | Automated suite, on private copies and private data |

Other commands: `./vega status`, `./vega stop`, `./vega start mobile` (one project: `backend`, `desktop`, `mobile`, `console`, `tests`), `./vega test` (backend service tests), `./vega reset` (erase backend data). To change a port, set `VEGA_BACKEND_PORT`, `VEGA_DESKTOP_PORT`, `VEGA_MOBILE_PORT`, `VEGA_CONSOLE_PORT` or `VEGA_TESTS_PORT` before starting.

The sites are separate, so they cannot see each other's browser storage. They are linked only through the backend service, which accepts calls from the desktop, mobile and console addresses and no others.

The mobile app and the desktop app are the same customer account. Cash, holdings, orders and settings are kept in the backend service, so what you do on one shows on the other within about two seconds.

**Single-site demo.** The published copy on GitHub Pages has no backend service, so there the app and console run on one site and share browser storage. The same happens locally if you serve the folder with `python3 -m http.server`. `env.js` decides which mode is used.

## What is inside

| Area | Highlights |
|---|---|
| Home | Portfolio-first dashboard, daily brief, health score, goals, market mood |
| Stock page | Live chart with indicators, trade from chart, depth, scorecard, financials, technicals, news |
| Order ticket | All-in charges, break-even move, margin, stop-loss + target, risk-based sizing, nudges |
| Portfolio | Holdings, positions, analytics and stress test, tax planner, family view |
| Profit & loss | One net figure across stocks, F&O, commodities, MTF and mutual funds after every charge; by segment; day-by-day calendar; what you paid Vega and what was passed on |
| Margin & square-off | Square off one, intraday, losing or all; convert intraday; auto square-off rules, times and fee; your own earlier rules; margin rates, lower leverage, calculator; history with reasons |
| F&O | Comprehension gate, option chain, futures (three monthly contracts, margin, rollover), strategy builder with payoff and chance of profit, pulse, scalper |
| Commodities | MCX futures: 17 contracts in gold, silver, energy and base metals; lot value and margin up front; delivery-period protection; rollover |
| Invest | Direct mutual funds (one-time, SIP, XSIP by bank mandate, STP, SWP, withdraw, switch), stock SIP, fund order tracker, baskets, IPO, bonds, US stocks |
| Screener | Plain-English queries with the interpretation shown |
| Tools | Journal, guardrails and kill switch, backtester, paper trading, alerts, baskets, calculators, goals |
| Copilot | Explains from your data with sources; never recommends; never places an order |
| Learn, Account | Lessons and glossary; modes, notifications, security, reliability, pricing |

Press `⌘K` (or `/`) anywhere to search or type a command such as `buy 10 infy`.

The full feature write-up and competitor comparison is in [docs/FEATURES_AND_COMPARISON.md](docs/FEATURES_AND_COMPARISON.md).

## Console and backend systems

Open the console (http://localhost:8772/ locally, `/console/` on the published demo) for the internal side of the broker: CRM, service desk, dealer desk, order management, risk, back office, payouts, reconciliation, surveillance, audit, MIS and reports (30 screens, 8 staff roles). It is separate from the app but linked to it: an order placed in the app shows in the console, and a decision made in the console (block, payout, ticket reply, square-off) reaches the app.

Best way to follow one customer click: open **Mission control** (the console's first screen). The live app sits in a phone frame beside the system pipeline; tap in the phone and watch each system light up in order. Then **Customer journey** for the customer's whole timeline, and click any order for the hop-by-hop detail.

Also added to the app: DDPI, IPO in the main menu, Help and support, an order tracker, and withdrawal status.

Details: [docs/CONSOLE_AND_BACKEND.md](docs/CONSOLE_AND_BACKEND.md). Square-off, margin settings and profit and loss for customer and broker: [docs/MARGIN_SQUAREOFF_AND_PNL.md](docs/MARGIN_SQUAREOFF_AND_PNL.md). Commodities, stock SIP and the mutual fund order types, with their rules, sources and comparisons: [docs/COMMODITIES_SIP_AND_FUNDS.md](docs/COMMODITIES_SIP_AND_FUNDS.md).

## Tests

Open http://localhost:8773/tests/ and press Run all (or add `?run`). 161 checks across smoke, sanity, unit, integration, system, regression, UAT, load, stress, spike, soak, security, usability and compatibility. Results, measured figures and what is not covered: [docs/TEST_REPORT.md](docs/TEST_REPORT.md). The backend service has 17 tests of its own: `./vega test`.

## Structure

```
index.html
css/styles.css        design system, dark and light themes, responsive layout
js/core.js            namespace, formatters, icons
js/data.js            demo universe (stocks, funds, baskets, IPOs, lessons)
js/market.js          simulated quotes, candles, depth, indicators
js/options.js         Black-Scholes pricing, Greeks, chains, strategy analytics
js/store.js           account state, order engine, GTT, alerts, guardrails, analytics
js/charts.js          canvas price and payoff charts, SVG helpers
js/ui.js              shell, command palette, notifications, onboarding
js/orderpad.js        order ticket
js/views-*.js         one file per area
js/app.js             router and live updates
js/link.js            connects the app to the backend systems
backend/              shared record, gateway, OMS, RMS, back office, straight-through engine
console/              internal console (34 screens)
tests/                automated test suite
services/backend/     backend service (server.py, its tests, its data)
services/desktop/      server for the desktop app site
services/mobile/       server for the mobile app site
mobile/                phone-frame page for the mobile site
services/console/     server for the console site
services/tests/       server for the test runner
vega                  launcher for the four projects
env.js                where a site finds the others (empty for the single-site demo)
```

## Limits

Prices, fundamentals, news, funds and IPOs are sample data. Margins and charges are simplified. Copilot is rules-based. Nothing here is investment advice.

## Guide mode

Every screen opens with a Guide panel: what the screen does, why it matters, and how it compares with other apps. Each comparison is tagged "Only in Vega", "Better here" or "Standard elsewhere too". Use Next / Back in the panel to tour all screens in order, or switch it off with the Guide button in the top bar. The text lives in `js/guide.js`.

## Mobile app

Vega is an installable web app (PWA): no app store, it installs from the browser, opens full screen from the home screen and works offline.

- iPhone / iPad (Safari): Share → Add to Home Screen → Add.
- Android (Chrome): ⋮ menu → Install app.
- Or open More → Install the app inside Vega.

On phones the layout switches to a bottom tab bar, dialogs and the order ticket become bottom sheets, and the Guide shrinks to a compact card that opens a sheet. Files: `manifest.webmanifest`, `sw.js`, `js/pwa.js`, `icons/`.

## MTF (pay later)

MTF has its own screen in the main menu and is on the order ticket in both Lite and Pro. It shows the amount borrowed, interest per day and accrued, P&L after interest, the margin-call price, a planner and eligible stocks. A borrowing cap (default 30% of account value) is enforced on every MTF order. Code: `js/views-mtf.js` and `V.mtf` in `js/store.js`. The model is simplified: leverage comes from company size, not exchange VaR/ELM.
