# Vega — broking app prototype

A working, front-end-only prototype of a retail broking app for India. It runs on simulated market data with a demo account; no real orders are placed.

## Run it

No build step and no dependencies.

```bash
python3 -m http.server 8765
```

Then open http://localhost:8765.

To publish on GitHub Pages, push this folder and enable Pages for the branch root.

## What is inside

| Area | Highlights |
|---|---|
| Home | Portfolio-first dashboard, daily brief, health score, goals, market mood |
| Stock page | Live chart with indicators, trade from chart, depth, scorecard, financials, technicals, news |
| Order ticket | All-in charges, break-even move, margin, stop-loss + target, risk-based sizing, nudges |
| Portfolio | Holdings, positions, analytics and stress test, tax planner, family view |
| F&O | Comprehension gate, option chain, strategy builder with payoff and chance of profit, pulse, scalper |
| Invest | Direct mutual funds, baskets, IPO, bonds, US stocks, SIPs |
| Screener | Plain-English queries with the interpretation shown |
| Tools | Journal, guardrails and kill switch, backtester, paper trading, alerts, baskets, calculators, goals |
| Copilot | Explains from your data with sources; never recommends; never places an order |
| Learn, Account | Lessons and glossary; modes, notifications, security, reliability, pricing |

Press `⌘K` (or `/`) anywhere to search or type a command such as `buy 10 infy`.

The full feature write-up and competitor comparison is in [docs/FEATURES_AND_COMPARISON.md](docs/FEATURES_AND_COMPARISON.md).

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
