# Square-off, auto square-off, margin settings, and profit and loss

Added 19 December 2026. Four things that existed in pieces and were hard to find are now built end to end: squaring off positions, automatic square-off with its rules, margin settings for the firm and the customer, and one overall profit-and-loss view for the customer and for the broker.

Rules and competitor figures come from the pages listed at the end, read on 19 December 2026. Regulatory facts were taken from broker pages, not from SEBI or exchange circulars directly, and are marked where that matters. Prices and the customer book are simulated.

## Where to find each thing

| Thing | Customer app | Console |
|---|---|---|
| Square off one, intraday only, losing only, or all | **Margin & square-off** in the main menu (More on a phone) → Now; also Portfolio → Positions | Trading operations → **Margin and square-off** → Watch |
| Convert intraday to delivery or carry forward | Margin & square-off → Now → Convert | — |
| Auto square-off rules, times, fee | Margin & square-off → **Auto square-off** | Margin and square-off → Margin plan |
| The customer's own square-off rules | Margin & square-off → Auto square-off → Your own rules | Shown read-only on Watch |
| Margin rates and calculator | Margin & square-off → **Margin rates** | Margin and square-off → Margin plan, Stock margins |
| Choose lower leverage | Margin & square-off → Margin rates → Your intraday leverage | Shown read-only on Watch |
| Square-off history with reasons | Margin & square-off → **History** | Margin and square-off → Square-off log |
| Overall profit and loss | **Profit & loss** in the main menu | Insight → **Profit and loss** → Live client, both sides |
| What the customer paid the broker | Profit & loss → What you paid | Same total under "Firm side" |
| Broker's income, costs and profit | — | Insight → Profit and loss → Firm |
| How customers are doing overall | — | Insight → Profit and loss → Customers |

## 1. Square-off

### How it works

- **By the customer.** One position, all intraday positions, only the losing positions, or everything. A confirmation shows each order and the result at current prices. No square-off fee; normal charges apply. Shorts are closed first so margin is released before longs are sold.
- **Convert instead of closing.** A long intraday stock position can become delivery (paid in full, shares move to holdings). An intraday F&O or commodity position can become carry forward. A short intraday stock position cannot be carried and must be closed. Converting is free and shows the extra money needed first.
- **By the risk desk.** From the console, one position or everything, or an intraday square-off run for stocks, F&O or commodities. The customer is told who closed the position and why.

Every square-off is recorded with who closed it, the reason, the result and any fee. The customer sees the record under History; the desk sees the same record in the square-off log.

## 2. Auto square-off

| Trigger | When | Fee |
|---|---|---|
| Intraday cut-off | Stocks 15:20, F&O 15:25, commodities 25 minutes before the close | ₹50 + GST per order |
| Losses reach 80% of margin | Warning at 70%. The worst position is closed first, then the next, until losses are back under the line | ₹50 + GST |
| Margin shortfall | Margin needed is more than the balance, for example after a margin increase. The customer is told at once; if it is not covered, the largest position is closed | ₹50 + GST |
| Commodity delivery period | Delivery contracts are closed before the last five trading days | None |
| The customer's own rules | Earlier closing time, loss limit per position, profit target for the day, earlier margin level | None |

All of these are settings in the console's margin plan, not fixed in code.

**The customer's own rules** can only act earlier than the firm's. They run in the engine, not on the phone, and never carry a fee.

**Try it now.** The prototype's market runs all day, so the cut-off may be hours away. Auto square-off → "Run the intraday cut-off now" runs it at once on open intraday positions, with the fee, exactly as at 15:20. A position opened after the cut-off is treated as belonging to the next session.

### Against other apps

| | Vega | Elsewhere (pages read) |
|---|---|---|
| Stock intraday cut-off | 15:20, set by the desk | Zerodha 15:25; Groww 15:20; Upstox 15:25; Angel One 15:15; Dhan 15:20 |
| Fee per auto square-off order | ₹50 + GST | Zerodha ₹50 + GST; Groww ₹50 + GST; Upstox ₹75 (Basic) or ₹50 (Plus) + GST; Dhan ₹20 + GST |
| Margin square-off level | 80% of margin, warning at 70%, shown on a meter | Groww, Angel One, Dhan: 80%. Zerodha: may act when loss passes 50% of funds |
| Customer can set an earlier closing time | Yes | None found. Upstox has a 15-minute warning timer |
| Customer loss limit per position, day profit target, earlier margin level | Yes, free | Not found as account-level rules |
| Fee when the customer's own rule acts | None | — |
| Countdown to cut-off on each position | Yes | Not found |
| Reason stored with each square-off, visible to customer and desk | Yes | Not found |
| Square-off order that cannot fill (stock frozen at its limit) | **Described, not simulated** | Zerodha, Groww: becomes delivery; shorts go to auction with extra margin. Dhan: closed at next open |
| MTF shortfall timeline | Own flow on the MTF screen | Angel One T+4 / T+7; Groww from T+2; Zerodha funds due by 11:00 am |

## 3. Margin settings

### The firm's margin plan (console)

| Setting | Default | Notes |
|---|---|---|
| Intraday stock margin | 20% | The regulatory floor since September 2021 (five times) |
| Extra margin on futures, options sold, commodities | 0 | Added on top of exchange margin for volatile days |
| Warning and square-off levels | 70% and 80% of margin | |
| Cut-off times | 15:20, 15:25, 25 minutes | |
| Auto square-off fee | ₹50 | |
| Time to cover a shortfall | 30 seconds | Shortened for the prototype; real brokers give until a stated time |
| Stock margins | none | A higher intraday margin for a single stock, up to 100% |
| Timed square-off | On | Pausing needs a second person |

A change that makes things safer (more margin, earlier cut-off, lower loss level) applies at once, recalculates every open position, and the customer is notified. A change that loosens anything is sent for approval by a second person in Risk. Every change is written to the audit trail with the old and new value.

### The customer's side (app)

- **Margin rates**: the table for every product as it stands now, including any stock carrying a higher margin.
- **Your intraday leverage**: choose 3x, 2x or none instead of the firm's five times. Each intraday stock order then blocks more margin. Refused if open positions could not meet the higher margin.
- **Margin calculator**: margin, leverage, and what a 1% move does to the margin.
- **Meter**: losses as a share of margin held, with the warning and square-off levels marked.

### Against other apps

| | Vega | Elsewhere (pages read) |
|---|---|---|
| Published margin by product | Yes, live from the plan | Standard |
| Broker may charge above the exchange minimum | Yes, with a notification | Groww and Dhan reserve the right; Zerodha adds margin on some stock options at expiry |
| Customer-chosen lower leverage | Yes | Not found |
| Loss-to-margin meter | Yes | Not found |
| Pledging shares for margin, with haircuts and the 50% cash rule | **No** | Zerodha and others |
| Margin penalty reporting | **No** | Exchange penalty 0.5% to 1% of shortfall (5% for repeats); brokers must bear upfront-margin penalties |

## 4. Profit and loss

### Customer (app → Profit & loss)

- **Overall**: one net figure after every charge; booked and not yet booked; by segment (delivery, intraday, MTF, options, futures, commodities, mutual funds); MTF interest and fees as their own line; dividends. Period: today, 7 days, 30 days, all. CSV download.
- **Day by day**: a 35-day calendar coloured by net result after charges, with days traded, share of days in profit, best and worst day.
- **What you paid**: costs split by who received them. "Total to Vega" (brokerage, MTF interest, depository charge, fees) and "Total passed on" (transaction taxes, exchange charges, stamp duty, GST), and costs as a share of turnover and of gross profit.
- **Closed trades**: each closing trade with booked result, charges and net.

### Broker (console → Insight → Profit and loss)

- **Firm**: income by line (F&O brokerage, other brokerage, MTF interest, depository fees, auto square-off fees), costs by line, profit before tax, margin, income and cost per customer. Modelled from the 161 seeded customers; cost ratios are assumptions stated on the screen.
- **Customers**: share of customers in profit, combined customer P&L, by customer type, largest profits and losses with the firm's income from each, and charges as a share of profit.
- **Live client, both sides**: the customer's segment P&L exactly as the app shows it, next to what the firm earned from that account. The "Total to the firm" figure is the same number the customer sees as "Total to Vega".

### Against other apps

| | Vega | Elsewhere (pages read) |
|---|---|---|
| One net figure across all segments, after charges | Yes | Angel One: charges column, no single net figure. Upstox: realised only. Groww: stocks and F&O in separate reports |
| Mutual funds in the same total | Yes | Not found on any page read |
| Daily calendar after charges | Yes | Zerodha heatmap shows gross realised P&L |
| "What the broker earned from you" as one line | Yes | Not found |
| Charges breakdown | Yes | Upstox, Angel One, Zerodha |
| Tax P&L for the whole account | **Shares only** (Portfolio → Tax) | Zerodha Console tax P&L |
| Verified, shareable P&L | **No** | Zerodha |

For scale, publicly reported broker results: Zerodha FY25 revenue ₹8,847 crore and profit ₹4,237 crore; Dhan FY25 revenue ₹877 crore; Groww FY26 operating revenue ₹4,644.6 crore. The prototype's firm view is a model of a small book and is not comparable with these.

## Backend flow

1. The app's engine checks open positions on every tick in the live session: cut-off times, the customer's rules, losses against margin, and shortfall.
2. A square-off is an ordinary market order tagged with its cause. It passes the same central risk checks, order management and exchange path as any order. Its source shows in the order book as "Auto square-off", "Customer rule" or "RMS square-off".
3. When the firm closes the position, the fee is debited to the customer ledger with GST, booked as fee income in the back office, and written to the back-office ledger.
4. The square-off is written to the desk's log with the reason, and an event is raised on the risk timeline. Margin warnings and margin calls are raised the same way.
5. Margin plan changes travel the other way: console → backend state → the app's margin formula, with a customer notification.

## What is simulated or not built

- Square-off orders always fill. The price-limit case is described on screen but not simulated.
- The shortfall grace period is seconds, not a clock time.
- Exchange holidays are not modelled.
- Pledging, collateral haircuts and margin penalty reports are not built.
- The firm's income and costs are a model of seeded customers.
- In the split-site set-up the engine runs in whichever customer site is the live session.
- Tests that open intraday positions can be affected if the run crosses 15:20 on the clock.

## Sources read on 19 December 2026

Zerodha support: intraday auto square-off timings; auto square-off charges; converting MIS to CNC or NRML; circuit limit with intraday product; square-off by Zerodha; RMS policy on MTF; margin penalty rates; types of margin; pledging; P&L reports; P&L heatmap. Zerodha Z-Connect on margin penalties; Zerodha bulletin on intraday leverage from September 2021.
Groww: help on auto square-off; risk policy; peak margin blog; P&L report help; F&O P&L dashboard update.
Upstox help centre: auto square-off timings and charges; square-off timer; P&L report.
Angel One: square-off support page; P&L report guide.
Dhan: auto square-off timings; risk management policy; blog on timings; realised P&L report.
Entrackr on Zerodha and Dhan FY25 results; Inc42 on Groww's revenue mix.

Not verified: Angel One's auto square-off fee; whether any broker offers customer-chosen leverage or an account-wide P&L including mutual funds (none was found, which is not proof of absence); SEBI and exchange circular texts. Broker pages disagree with each other on some timings (Dhan's blog says 15:10 for stocks; Groww's policy says 10 minutes before close).
