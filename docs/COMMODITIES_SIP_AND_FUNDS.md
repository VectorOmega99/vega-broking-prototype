# Commodities, stock SIP and the full mutual fund set

Added 19 December 2026. This covers four things that were missing or thin: commodity futures (MCX), stock SIP, and mutual fund orders beyond a simple purchase (one-time, SIP and XSIP by bank mandate, STP, SWP, withdrawal, switch). Each is built end to end: customer app on mobile and desktop, backend life cycle, risk checks, and console desks.

Rules and figures come from the research listed at the end, read on 19 December 2026. Where a source could not be checked it is marked **unverified**. Prices, schemes and NAVs are simulated.

## Where to find each thing

| Thing | Customer app | Console |
|---|---|---|
| Commodities | **Commodities** in the main menu (More → Commodities on a phone) | Trading operations → **Commodities desk**; Risk (RMS) segment switch; Switches |
| Stock SIP | Invest → **SIP, STP, SWP** → Add a stock SIP | Order flow (source "SIP engine"); Mutual funds desk → SIP, STP, SWP |
| One-time fund purchase | Invest → Mutual funds → Invest → **One-time** | Back office → **Mutual funds desk** → Orders |
| SIP / XSIP | Fund sheet → **SIP**; paid by bank mandate (XSIP) or Vega balance | Mutual funds desk → SIP, STP, SWP and Mandates |
| Bank mandate | Mandate card on Invest → Mutual funds and on the plans tab | Mutual funds desk → Mandates |
| SWP | Your funds → **SWP** | Mutual funds desk → SIP, STP, SWP |
| STP and switch | Your funds → **Transfer** | Mutual funds desk → Orders (two legs) |
| Withdrawal | Your funds → **Withdraw** (instant for liquid funds) | Mutual funds desk → Orders |
| Order tracking | Invest → **Fund orders** → tap an order | Journey button on any order or mandate |

## 1. Commodities (MCX)

### How it works

- **17 futures contracts**: Gold (1 kg), Gold Mini (100 g), Gold Guinea (8 g), Gold Petal (1 g), Silver (30 kg), Silver Mini (5 kg), Silver Micro (1 kg), Crude Oil (100 barrels) and Mini (10), Natural Gas (1,250 mmBtu) and Mini (250), Copper (2,500 kg), Zinc and Zinc Mini, Aluminium and Aluminium Mini, Lead. Lot sizes and tick sizes follow the MCX specifications as mirrored by broker sites.
- **Activation**: commodities are a separate segment. The customer confirms three statements (lot value, evening moves, delivery) and account operations record the activation. Paper mode works without activation.
- **Market screen**: each row is the nearest contract that still accepts new positions, with the price, what one lot is worth, and the margin for one lot.
- **Contract screen**: all three expiries with open interest, contract value and margin; a table of what a 0.5%, 1% and 3% move does to one lot; and the rules in plain words (quote unit, tick value in rupees, margin, daily price limit, largest order, what happens at expiry).
- **Order ticket**: the normal ticket, with lot, quote unit, rupees per ₹1 move and margin. It warns that loss is not capped and is settled daily, and warns as a delivery contract nears its last days.
- **Positions**: lots, P&L, margin held and the trading days left before Vega closes the position. Roll moves it to the next contract and shows the price gap and both sets of charges first.

### Rules applied

| Rule | In the prototype | Source |
|---|---|---|
| Charges | Brokerage ₹20 or 0.03%, lower; CTT 0.01% on the sell side; exchange charge 0.0021%; stamp duty 0.002% on buys; SEBI fee ₹10 a crore; 18% GST | Zerodha charges page |
| Margin | Gold 7% (6% plus 1% extreme-loss margin); silver, crude, natural gas 11%; base metals 10% (**unverified**) | Dhan contract pages |
| Energy near expiry | Extra 5%, 10%, 15%, 20%, 25% of contract value over the last five trading days of crude oil and natural gas | Zerodha support |
| Delivery contracts | No new positions in the last five trading days; open positions are closed before then. Tender margin shown as 5% extra (brokers quote "up to 5%") | Upstox, Zerodha, FYERS |
| Cash-settled contracts | Can be held to expiry day, then closed | Zerodha support |
| Largest single order | Gold 10 kg, silver 600 kg, crude 10,000 barrels, natural gas 60,000 mmBtu; others set by the same proportion (**unverified**) | Dhan contract pages |
| Daily price limit | Gold 3%, others 4% for the first band | Dhan contract pages |
| Hours | 09:00 to 23:30, or 23:55 from 2 November to 12 March | MCX circulars via Zerodha bulletins |

### Against other apps

| | Vega | Elsewhere |
|---|---|---|
| Lot value and margin in the list | Yes | Usually only the quoted price until the ticket |
| One balance with stocks and F&O | Yes | Zerodha had a separate commodity ledger until July 2024; others **unverified** |
| Delivery-period contracts marked Exit only | Yes | Brokers square off before the tender period; Zerodha at 10:30 pm the day before, with a ₹50 fee |
| Days-left countdown on each position and one-step roll with cost | Yes | Not found in the material read; **unverified** for each app |
| Loss limit and kill switch cover the evening session | Yes | Not found |
| Commodity options | **No** | Zerodha, Upstox, Dhan and others offer MCX options |
| NCDEX farm contracts | **No** | Angel One |
| Physical delivery | **No** | Zerodha allows gold delivery by ticket; Groww and Dhan do not |
| TradingView charts for commodities | **No** | Upstox, Dhan |

### Backend and console

An order runs through the same path as any other: gateway → central risk checks → order management → exchange → back office. For a commodity the risk check uses the commodity segment switch (per client and for all clients) and a contract-value limit of ₹2 crore; the order is routed to the MCX gateway and gets an MCX reference; the back office books CTT and a daily mark-to-market obligation instead of T+1 share settlement.

The **Commodities desk** shows open positions with margin and days to the delivery period, a square-off button per position, commodity orders with their MCX reference, the session times, and the house rules. Every 15 seconds the live app closes any position that has entered its delivery period (or expiry day for cash-settled contracts) and tells the customer.

## 2. Stock SIP

### How it works

- By **amount** (buys as many whole shares as the amount covers; the rest stays in the balance) or by **quantity**.
- **Daily, weekly or monthly.**
- Paid from the **Vega balance**, or with a **bank mandate** that pulls the shortfall from the bank just before the order.
- Orders are market-price delivery buys placed by the SIP engine. In the console they carry the source "SIP engine".
- **Pause** (1 to 6 months), **skip next**, cancel. Cancel offers Pause first.
- A short balance is a **miss, not a retry**. Three misses in a row stop the plan.
- "Run now" on each plan is a prototype shortcut so an instalment can be seen without waiting for the date.

### Against other apps

| | Vega | Elsewhere |
|---|---|---|
| Amount or quantity | Both, on phone and desktop | Zerodha: amount on both, quantity on web only. Groww, Upstox, Dhan: both. Angel One support page shows amount only |
| Frequency | Daily, weekly, monthly | Zerodha, Angel One, Dhan: the same. Groww, Upstox: weekly, monthly |
| Bank mandate top-up | Yes | Zerodha (UPI AutoPay, amount-based), Groww, Angel One |
| Fee per SIP order | None beyond normal charges | Upstox: ₹20 or 2.5% per executed order (2024 reply) |
| Reason shown for a miss, and misses left | Yes | Share India documents the miss rule; Upstox cancels after five failures |
| Multi-stock SIP with weights | **No** (use Baskets) | Zerodha |
| Chosen execution time | **No** | Dhan (9:30 am to 3:00 pm), Zerodha (time slot) |
| Step-up on stock SIP | **No** | ICICI Direct |

## 3. Mutual funds

### Order types

| Type | What it does | Paid by | Dates shown |
|---|---|---|---|
| One-time | Buys units once | Vega balance | NAV date, date units arrive, stamp duty |
| SIP | Buys on a schedule: weekly, monthly, quarterly; until stopped or for 12 to 120 instalments; optional yearly raise | Vega balance on the day | Next date |
| XSIP | The same, collected from the bank by mandate with nothing for the customer to do | Bank mandate | Next date |
| Withdraw | Sells units, oldest first | To the bank from the fund house | Payout date; instant for liquid funds |
| SWP | Withdraws a fixed amount monthly or quarterly | To the bank | How long the money lasts |
| STP | Moves a fixed amount from one fund to another weekly or monthly, a set number of times | Between schemes | Each leg tracked |
| Switch | Moves an amount or everything at once | Between schemes | Each leg tracked |

### Rules applied

| Rule | In the prototype | Source |
|---|---|---|
| Cut-off | 2:30 pm, or 1:00 pm for liquid funds (exchange-platform cut-offs; the fund house's are 3:00 pm and 1:30 pm). Later orders and weekend orders get the next working day's NAV | BSE StAR MF payment page; Motilal Oswal explainer |
| Units | Liquid: on the NAV date. Others: one working day later | BSE StAR MF |
| Stamp duty | 0.005% on every purchase, SIP instalment and transfer in | Nippon India |
| Sale order | Oldest units first (FIFO); only the gain is taxed | DSP |
| Exit load | Per scheme, on units younger than the load period only (fictional scheme terms) | — |
| Tax estimate | Equity funds: 20% short-term, 12.5% long-term above ₹1.25 lakh a year, 12 months. Debt funds: slab rate. Gold and international funds: 12.5% after 24 months, else slab. STT 0.001% on equity fund sales | ICICI Prudential tax reckoner 2026-27 |
| Payout | Liquid T+1, others T+2, international T+5, straight to the customer's bank | Business Standard; BSE notice on pool accounts |
| Instant withdrawal | Liquid funds only: ₹50,000 or 90% of the fund value a day, whichever is lower | PPFAS |
| Tax-saver lock-in | Units younger than three years cannot be sold | — |
| Mandate | UPI AutoPay up to ₹1,00,000 a debit; e-NACH up to ₹10,00,000 a debit, 2 to 5 working days to register (the prototype registers in seconds). One mandate funds many SIPs if the day's debits stay within the limit | Business Today on RBI limits; BSE XSIP page (snippet only) |
| Missed instalments | Not retried. Customer told after the first. Three in a row cancel the plan; two for quarterly | Taurus MF FAQ on uniform SIP cancellation |
| Cancellation | Takes effect within two working days | SEBI rule from 1 December 2024, via Angel One |
| Pause | 1, 2, 3 or 6 months | Fund-house specific; 2020 source |
| STP | Same fund house: one transfer. Different fund houses: paid to the bank, then bought from the bank by mandate | Zerodha Coin STP page |

Note on XSIP: BSE's older netbanking-biller SIP (ISIP) was discontinued on 1 April 2026, and SIPs on the exchange platform now run on mandates. That is why the bank mandate is the default here and the Vega-balance SIP is the fallback.

### Against other apps

| | Vega | Elsewhere |
|---|---|---|
| All order types on one fund sheet, in the app | Yes | Groww described STP and SWP as web-only (older blog). Coin has SWP and STP in the app |
| STP across fund houses | Yes, through the bank mandate | Zerodha Coin: yes. Groww: same fund house only |
| Withdrawal preview: FIFO units, exit load, STT, tax split | Yes | Not found in the material read; **unverified** for each app |
| SWP shows how long the money lasts | Yes | Not found |
| Order tracker naming each party | Yes | Single status word is common |
| Miss reason and misses left before cancellation | Yes | Not found |
| Step-up on by default | Yes | Step-up exists on Coin and others; default **unverified** |
| Cancel offers Pause first | Yes | Groww offers skip; three skips cancel |
| Direct plans, zero commission | Yes | Coin, Groww, Kuvera and others |
| Import funds held elsewhere | **No** | INDmoney, Kuvera through MF Central or a consolidated statement |
| Switch regular plan to direct | **No** | Paytm Money |
| Capital-appreciation or flexi STP, appreciation-only SWP | **No** | Offered by fund houses |
| Real scheme catalogue | **No** (16 fictional schemes) | Thousands |

### Backend life cycle

A fund order is not a stock order, so it has its own path:

1. **App**: order placed, or an instalment raised by the plan engine.
2. **Risk**: account status and the mutual-fund switch.
3. **Account ops**: KYC validated, bank verified, nominee on file, FATCA declared.
4. **Payment**: trading balance debited, or a mandate debit presented (checked against the mandate limit for the day), or funded by the transfer-out leg.
5. **BSE StAR MF**: order sent with the cut-off and NAV date; then accepted with an order number.
6. **Clearing corporation (ICCL)**: funds settled to the fund house.
7. **Registrar (CAMS or KFintech)**: units allotted at the NAV, or redemption processed with exit load and STT.
8. **Demat / bank**: units credited, or payout sent straight to the customer's bank with a reference.
9. **Back office**: matched against the registrar feed; ledger entry.
10. **Notifications and CRM**.

Real allotment takes one to two working days. The prototype completes it in about six seconds unless the desk is set to manual.

### Mutual funds desk (console)

- **Orders**: every order with source, scheme, fund house, registrar, amount, units, NAV date, how it was paid and status. Process or reject with a reason; open the journey; export.
- **SIP, STP, SWP**: every registered plan with amount, frequency, payment route, next date, instalments done and state, plus the plan event log (registered, paused, missed, cancelled).
- **Mandates**: register or reject a pending mandate; cancelling an active one needs a second person.
- **Holdings and reconciliation**: holdings as the registrar shows them, money collected by mandate and by balance, stamp duty, exit load, unmatched items.
- **Desk controls**: switch straight-through processing off so every order waits for a person; arm "bounce the next mandate debit" to see a failed SIP reach the customer.
- **Switches**: Mutual funds can be paused for all customers; purchases stop, withdrawals continue.

A rejected purchase returns the money to the balance. A rejected withdrawal returns the units, lot by lot, to their original dates.

## What is simulated or not built

- Prices, schemes, NAVs, bank, exchange, clearing corporation and registrar are all simulated. NAVs do not change day to day.
- Plans fall due on real calendar dates. "Run now" exists so they can be tried at once.
- Exchange holidays are not modelled, only weekends.
- No commodity options, NCDEX contracts or physical delivery.
- Mutual fund KYC, nominee and FATCA checks always pass; the desk can reject an order with those reasons.
- Tax figures are estimates for one order, ignoring other gains in the year and any exemption already used.
- In the split-site set-up the plan engine runs in whichever customer site is the live session.

## Sources read on 19 December 2026

Commodities: Zerodha charges page, support articles (MCX expiry and settlement, how long MCX contracts can be held, extra margin on crude and natural gas, physical delivery, commodity account opening) and market bulletins on trading hours; Dhan contract summary pages for gold, silver, crude oil, natural gas, copper; Upstox learning centre on the tender period and help centre on income proof; Groww announcements on commodity launch; algotest lot-size and broker comparison pages; FYERS commodity policy; Business Today on Zerodha's single ledger. MCX's own site could not be opened, so contract figures come from broker pages that mirror it.

Stock SIP: Zerodha Kite SIP help; Groww stock SIP page; Upstox community FAQ and help centre; Angel One support; Dhan support and blog; ICICI Direct FAQ; Share India FAQ.

Mutual funds: BSE StAR MF payment-mode page; Motilal Oswal on cut-off times; Business Standard on overnight-fund cut-offs, T+2 payout and Budget 2026; Nippon India on stamp duty; ICICI Prudential tax reckoner 2026-27; Cafemutual on ISIP discontinuation and mandate validity; Business Today on UPI AutoPay limits; NSE circular on SIP gap; Angel One on the two-day cancellation rule; Taurus MF FAQ on uniform SIP cancellation; Zerodha Coin pages on STP and order rejection; Groww help on STP, SWP and skipping; DSP on SWP tax; PPFAS on instant access; Tata MF on KYC status; SEBI circular on nomination.

Not verified from a primary source: BSE and NPCI circular texts, base-metal margins, per-contract tender margin, and how each competitor handles rollover, withdrawal previews and missed-instalment messages.
