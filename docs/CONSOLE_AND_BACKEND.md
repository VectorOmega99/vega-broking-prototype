# Vega Console and backend systems

The customer app is one half of a broker. This document covers the other half: the internal console used by sales, service, dealing, operations, risk, compliance and finance, and the backend systems that every customer action passes through.

Everything here is a working prototype. Place an order in the app and it appears in the console order book, the trade book, the ledger, the customer timeline, the reconciliation screen and the audit trail. Block the account in the console and the app refuses the next order with the reason the risk analyst typed.

Run locally with `./vega start`. Each part is its own project with its own environment and port:

| Project | Address |
|---|---|
| Backend service | http://localhost:8770 |
| Customer desktop app | http://localhost:8771/ |
| Customer mobile app | http://localhost:8774/mobile/ |
| Console | http://localhost:8772/ |
| Test runner | http://localhost:8773/tests/ |

On the published demo there is no backend service, so everything is on one site: `/`, `/console/`, `/tests/`.

## The best way to follow one customer click

Three views, in this order.

| Step | Where | What you see | Use it to |
|---|---|---|---|
| 1 | **Mission control** (the console's first screen) | The live app in a phone frame beside the system pipeline. Tap in the phone; each system lights up in the order it handled the request, and the step-by-step journey prints below. | Demonstrate or learn the flow |
| 2 | **Customer journey** | One customer over time: lifecycle stage (lead to funded to trading), every screen and tap, every system step, every staff action, in a single timeline. | Answer "what happened to this customer?" |
| 3 | **Journey detail** (click any order, payout or request anywhere) | One window with each system hop, its timing, the checks that ran, and the exact sentence the customer saw. | Answer "why?" |

Mission control is the recommended starting point because it needs no second window: the app runs inside the console page, so both sides update together.

## How it fits together

Twelve systems, each with its own data and its own screen in the console. They are independent of the app and of each other. One thing ties them together: every customer action gets a journey ID at the gateway, and each system writes what it did against that ID.

| System | What it does | Console screens |
|---|---|---|
| Customer app | Web and mobile front end | (the app itself) |
| API gateway | Stamps each request with the journey ID | Mission control, System health |
| Order management (OMS) | Validates, routes, tracks every order state | Order book, Rejections, Routes |
| Risk management (RMS) | Central limits, client status, scrip restrictions, square-off | Risk overview, Client risk, Rules, Restricted scrips, MTF book |
| Exchange | Acknowledges, matches, returns trades (simulated) | Order book |
| Back office | Trades, charges, ledger, settlement, contract notes, reconciliation | Trades, Settlement, Contract notes, Ledger, Reconciliation |
| Depository | Debits shares under DDPI or a one-time T-PIN | Account requests, DDPI |
| Bank and payments | UPI pay-ins, payouts to the verified account | Payouts, Ledger |
| Account operations | Onboarding checks, DDPI, segment activation, IPO bids | Account requests, KYC queue, Corporate actions and IPO |
| Service desk | Tickets with the journey attached, complaints, call-and-trade | Service desk, Ticket, Complaints, Dealer desk |
| CRM | Customer 360, lead pipeline, campaigns with suitability rules | Clients, Customer 360, Leads, Campaigns |
| Surveillance and compliance | Pattern alerts, approvals, audit trail, regulatory calendar | Surveillance, Approvals, Audit trail, Regulatory calendar |

Management screens sit on top: MIS dashboard, Revenue, Reports (17 exports), Feature switches, System health, Roles and access.

### What happens when a customer places an order

1. **App** sends the order.
2. **Gateway** opens a journey and stamps the ID.
3. **OMS** validates the order.
4. **RMS** runs the customer's own guardrails, then funds and margin, then seven central checks: client status, trading mode, segment, scrip restriction, single-order value, price reasonability, order rate.
5. **Exchange** acknowledges and fills.
6. **Back office** books the trade, charges and ledger entries, and sets the settlement date.
7. **Depository** debits shares on a sale, under DDPI or a T-PIN.
8. **Notifications** tells the customer; **CRM** updates the timeline and revenue; **Surveillance** checks the pattern.

A rejected order stops at the system that refused it. The reason is written once and shown in the same words to the customer, the service agent and the risk analyst.

### What flows back from the console to the app

| Staff action | Effect in the app |
|---|---|
| Block account, or set to exit-only | Next order refused with the stated reason; banner shown |
| Restrict a scrip | Fresh buys refused; exits allowed |
| Switch off a segment for the client | That product refused; others unaffected |
| Declare an incident | App becomes exit-only with a plain banner |
| Approve or reject a payout | Notification with bank reference, or money returned with the reason |
| Approve DDPI or an IPO bid | Status changes in the app; notification |
| Reply to a ticket | Message in Help, plus a notification |
| Goodwill credit | Cash credited; ledger entry |
| Call-and-trade order | Order placed through the same pipeline, marked "Dealer desk" |
| RMS square-off | Positions closed through the OMS, marked "RMS square-off" |
| Announcement | Banner in the app |

## Features and why they matter

"Usual set-up" below means the common pattern at Indian brokers: a rented trading core, a separate back-office package, and a general-purpose CRM. Individual brokers differ, and several large ones have built their own stacks.

| Feature | What it does | Usual set-up | Why it is better |
|---|---|---|---|
| One journey across every system | An order, payout or request opens as one timeline from tap to settlement | Separate OMS, back office, CRM and ticketing, each with its own log and ID | "Why was I rejected?" is answered in one click instead of by three teams |
| Mission control | Live app and system pipeline on one screen | No equivalent; flows are explained with slides | New staff learn the flow in minutes; demos need one window |
| Ticket arrives with the journey | The agent sees the failed check and a drafted reply | Agent asks the customer for details, then asks operations | Shorter handling time; the customer does not repeat themselves |
| Same reason for customer and staff | The sentence on the app is the sentence in the console | Internal codes that differ from the app message | No translation errors between teams |
| Order tracker in the app | Five steps from "received" to "settlement", with the date | Status word only | Fewer "where is my order" contacts |
| Suitability rules in the CRM | Each customer carries a do-not-pitch list; leverage campaigns skip at-risk customers and need Compliance approval | Call lists built on activity alone | Sales cannot push leverage to people it will hurt |
| Next best action | One suggested action per customer, based on their state (for example, "activate DDPI") | Generic campaign lists | Outreach that helps the customer |
| Restrict fast, relax slow | Tightening a control is immediate; loosening needs a second person | One permission for both directions | Controls fail safe |
| Customer guardrails staff cannot loosen | Loss limit, kill switch and MTF cap belong to the customer | Limits set only by the broker | Trust, and fewer blow-ups |
| Two-person approval | Maker and checker must be different people in the right role | Often by email or outside the system | Enforced, and on record |
| Live reconciliation | Orders, trades, ledger, payouts and bank entries are matched on every event | End-of-day or month-end files | Breaks found in minutes |
| Straight-through processing | Small payouts and standard requests clear without a person; exceptions queue | Manual queues for everything | Faster for customers; staff time goes to exceptions |
| Chained audit trail | Each entry carries the fingerprint of the one before; a button verifies the chain | Plain logs | Edits and deletions are detectable |
| Masked personal data | PAN, mobile, email and bank are masked; reveal needs a reason and is logged | Full data on screen | Less exposure; stands up to inspection |
| Incident mode | One switch makes the app exit-only with a plain banner and starts the reporting clock | An outage shows as errors | Customers can still get out |
| Revenue quality view | Share of revenue from loss-making customers, and concentration | Revenue totals only | Shows how exposed earnings are to rule changes |
| Regulatory calendar | Daily, monthly and event-driven obligations with owners | Spreadsheets | Fewer missed filings |
| Role-based workspaces | Eight roles; each sees its own modules and can act only where allowed | Shared logins or broad access | Least privilege by default |

## Roles

Switch the signed-in person from the menu at the top of the console.

| Role | Main screens | Can do |
|---|---|---|
| Admin | Everything | Everything |
| Sales | Clients, Customer 360, Leads, Campaigns | Work leads, add notes, send campaigns (leverage needs Compliance) |
| Service (CX) | Service desk, Complaints, Customer 360 | Reply, resolve, escalate, goodwill credit up to ₹500 |
| Dealer | Dealer desk, Order book | Call-and-trade orders |
| Operations | Payouts, Account requests, KYC, Reconciliation, Corporate actions | Decide payouts and requests, allot IPOs, close breaks |
| Risk | Risk screens, MTF book, Feature switches | Block, restrict, square-off, change rules |
| Compliance | Surveillance, Approvals, Audit trail, Regulatory calendar | Work alerts, approve, verify the audit chain |
| Finance | Revenue, Ledger, Reconciliation, Payouts | Decide payouts, approve large credits |

## Additions to the customer app

- **DDPI**: activate from Account or from the order ticket. Without it, a delivery sale needs a one-time T-PIN.
- **IPO**: in the main menu and on Home. Apply with a UPI mandate; operations approve and allot from the console.
- **Help and support**: raise a request from any order (the journey is attached automatically), see replies, rate the answer.
- **Order tracker**: "Track" on any order.
- **Withdrawals**: shown with their status and bank reference.
- **Banners**: account status, incidents and announcements set in the console.
- **Commodities**: MCX futures behind a segment activation; orders carry an MCX reference and commodity transaction tax.
- **Mutual fund orders and plans**: one-time, SIP, XSIP by bank mandate, STP, SWP, withdrawal and switch, each with a tracker.

## Margin and square-off desk, and profit and loss

Described with rules and sources in [MARGIN_SQUAREOFF_AND_PNL.md](MARGIN_SQUAREOFF_AND_PNL.md).

- **Margin and square-off** (Trading operations): the live client's positions with margin, running P&L and intraday cut-off; a meter of losses against margin; square-off per position, everything, or an intraday run by segment; the margin plan (intraday margin, extra margins, warning and square-off levels, cut-off times, fee) where safer changes apply at once and looser ones need a second person; per-stock margins; the square-off log with the cause of each.
- **Profit and loss** (Insight): the firm's income, costs and profit; how customers are doing overall and by type; and both sides of the live client's account, where the firm's earnings equal the customer's "Total to Vega".

## Commodities desk and mutual funds desk

Two console screens were added with these products. Both are described with their rules in [COMMODITIES_SIP_AND_FUNDS.md](COMMODITIES_SIP_AND_FUNDS.md).

- **Commodities desk** (Trading operations): open commodity positions with margin and days to the delivery period, square-off per position, commodity orders with MCX references, session times and house rules. The commodity segment can be switched per client in Risk and for everyone in Switches.
- **Mutual funds desk** (Back office): fund orders with process, reject and journey; the SIP, STP and SWP book with its event log; bank mandates (register, reject, cancel with a second approver); holdings and reconciliation against the registrar; a manual-review mode and a test that bounces the next mandate debit. A fund order has its own ten-step path through the exchange platform (BSE StAR MF), the clearing corporation and the registrar, separate from the stock order path.

## Prototype and production

| In this prototype | In production |
|---|---|
| App and console are separate sites linked by one backend service that stores the whole record as a document | Separate services on an event stream, each with its own database |
| The order, risk and back-office logic runs in the browser and saves through the backend service | That logic runs inside the services |
| Journey ID created in the page | Trace ID created at the gateway and carried in every message |
| One live customer; 160 other clients are generated | Every customer is live |
| Exchange, bank and depository are simulated | Exchange gateways, payment aggregator, CDSL or NSDL |
| Staff switch from a menu | Single sign-on, with a second factor for approvals |
| Permissions checked in the page; the backend only checks which site is calling | Permissions enforced on servers, per user |
| Timings are illustrative | Measured from spans in the trace |

Known limits:

- If the app is open in two tabs, only one acts as the live session.
- If the app tab is hidden for minutes, browsers slow its timers, so console decisions apply late. Mission control avoids this.
- On the single-site demo, two tabs writing within the same few milliseconds can still collide. With the backend service, the version check prevents this.

## Market context

Notes from desk research, for positioning only. Vendor names and regulatory items below come from public and secondary sources and were not verified against primary documents; check each before quoting it.

- Many Indian brokers rent their trading core (for example OmneNEST, ODIN, Symphony XTS, Kambala) and add a separate back office (for example TechExcel, Comtek) and a general CRM (for example LeadSquared, Freshworks). Published market-share claims for these vendors conflict with each other.
- Several large discount brokers have moved or are moving trading systems in-house.
- Recurring pain points reported in the trade press: dependence on a vendor core, outages, reconciliation breaks between systems, and difficulty producing order evidence for a complaint.
- Regulatory themes the console's calendar and controls are built around: technical-glitch reporting, upstreaming of client funds, running-account settlement, MTF reporting, peak-margin snapshots, call-and-trade recording, complaint timelines, cyber-resilience and anti-money-laundering reporting. Exact deadlines and thresholds change; confirm against current SEBI and exchange circulars.

## How the separate sites stay in step

- The app and the console never talk to each other. Each reads and writes the backend service.
- Every write names the version it was based on. If the other site wrote first, the backend refuses the write; the site then takes the newer version and applies its action on top, so neither change is lost.
- Each site asks the backend once a second whether anything changed, and reloads only when it has.
- The backend keeps its data in `services/backend/data/state.json`, so it survives a restart.
- If the backend stops, both sites keep working from memory and send the pending write when it returns.
- The customer's account (cash, holdings, orders, settings) is also kept in the backend, so the mobile app and the desktop app are one account. If both are used in the same second, the later save wins.
- Mission control embeds the mobile app site in a frame. The console cannot reach inside that frame; it sees the app's activity only through the backend, like any other system would.

## Files

```
backend/bus.js        browser-side client for the shared record: state, journeys, events, audit chain, sync
backend/services.js   gateway, OMS, RMS checks, back office, straight-through engine, staff commands
js/link.js            connects the app to the backend; applies console decisions in the app
js/views-support.js   Help and support in the app
console/              the console: index.html, kit.js (framework, permissions), seed.js (sample book), v-*.js (30 screens)
tests/                automated test suite (see docs/TEST_REPORT.md)
services/backend/     the backend service: server.py, test_server.py, data/
services/desktop|mobile|console|tests/   one small server per site
mobile/               phone-frame page for the mobile site
vega                  launcher: setup, start, stop, status, test, reset
env.js                addresses of the other systems (empty on the single-site demo)
```
