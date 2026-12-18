# Vega Console and backend systems

The customer app is one half of a broker. This document covers the other half: the internal console used by sales, service, dealing, operations, risk, compliance and finance, and the backend systems that every customer action passes through.

Everything here is a working prototype. Place an order in the app and it appears in the console order book, the trade book, the ledger, the customer timeline, the reconciliation screen and the audit trail. Block the account in the console and the app refuses the next order with the reason the risk analyst typed.

- Customer app: `/` (or `index.html`)
- Console: `/console/`
- Test suite: `/tests/`

## The best way to follow one customer click

Three views, in this order.

| Step | Where | What you see | Use it to |
|---|---|---|---|
| 1 | **Mission control** (`/console/#/control`) | The live app in a phone frame beside the system pipeline. Tap in the phone; each system lights up in the order it handled the request, and the step-by-step journey prints below. | Demonstrate or learn the flow |
| 2 | **Customer journey** (`/console/#/journey`) | One customer over time: lifecycle stage (lead to funded to trading), every screen and tap, every system step, every staff action, in a single timeline. | Answer "what happened to this customer?" |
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

## Prototype and production

| In this prototype | In production |
|---|---|
| Systems share browser storage on one site | Separate services on an event stream, each with its own database |
| Journey ID created in the page | Trace ID created at the gateway and carried in every message |
| One live customer; 160 other clients are generated | Every customer is live |
| Exchange, bank and depository are simulated | Exchange gateways, payment aggregator, CDSL or NSDL |
| Staff switch from a menu | Single sign-on, with a second factor for approvals |
| Permissions checked in the page | Permissions enforced on servers |
| Timings are illustrative | Measured from spans in the trace |

Known limits:

- If the app is open in two tabs, only one acts as the live session.
- If the app tab is hidden for minutes, browsers slow its timers, so console decisions apply late. Mission control avoids this.
- Two tabs writing within the same few milliseconds can still collide.

## Market context

Notes from desk research, for positioning only. Vendor names and regulatory items below come from public and secondary sources and were not verified against primary documents; check each before quoting it.

- Many Indian brokers rent their trading core (for example OmneNEST, ODIN, Symphony XTS, Kambala) and add a separate back office (for example TechExcel, Comtek) and a general CRM (for example LeadSquared, Freshworks). Published market-share claims for these vendors conflict with each other.
- Several large discount brokers have moved or are moving trading systems in-house.
- Recurring pain points reported in the trade press: dependence on a vendor core, outages, reconciliation breaks between systems, and difficulty producing order evidence for a complaint.
- Regulatory themes the console's calendar and controls are built around: technical-glitch reporting, upstreaming of client funds, running-account settlement, MTF reporting, peak-margin snapshots, call-and-trade recording, complaint timelines, cyber-resilience and anti-money-laundering reporting. Exact deadlines and thresholds change; confirm against current SEBI and exchange circulars.

## Files

```
backend/bus.js        shared record: state, journeys, events, audit chain, cross-tab sync
backend/services.js   gateway, OMS, RMS checks, back office, straight-through engine, staff commands
js/link.js            connects the app to the backend; applies console decisions in the app
js/views-support.js   Help and support in the app
console/              the console: index.html, kit.js (framework, permissions), seed.js (sample book), v-*.js (30 screens)
tests/                automated test suite (see docs/TEST_REPORT.md)
```
