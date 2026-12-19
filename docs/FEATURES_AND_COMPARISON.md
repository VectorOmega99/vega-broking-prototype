# Vega — features, USPs and side-by-side comparison

Vega is a working prototype of a retail broking app for India. This document explains what is in it, why each feature exists, and how it compares with the main Indian and global apps.

**Read this first**

- The prototype runs on **simulated prices and a demo account**. No real order is placed and no money moves.
- Competitor information comes from public product and pricing pages, reviews and press coverage read in **December 2026**. Where a point rests on a secondary source or on background knowledge it is marked *(unverified)*. Products change often; re-check any figure before using it in external material.
- Vega's own pricing is a **proposal** for the prototype, not a commercial commitment.
- "Best in market" here means the widest combination of features found across the apps reviewed, plus the gaps none of them fill. It is a design claim for a prototype, not a measured result.

---

## 1. The idea in one paragraph

Indian brokers have each solved one part of the problem: Zerodha for the self-directed investor, Groww for the first-time investor, Dhan and Sahi for the options trader, INDmoney for net-worth tracking, and Sensibull, Streak, Tickertape and smallcase as paid tools around them. Global apps add paper trading (thinkorswim), payoff-first options design (tastytrade), natural-language scans (Robinhood Cortex), recurring baskets (Trading 212, M1) and tax automation (Wealthfront). **Vega puts these in one account that adapts to the person**, and adds what the research says retail investors most need and no app gives them: guardrails they cannot argue with mid-trade, every cost shown before the order, and an honest mirror of their own behaviour.

## 2. Who it is for

| Persona | What Vega sets up | Features that matter most |
|---|---|---|
| **Just starting** | Lite mode, a "first steps" checklist, plain labels | Index-fund SIP with yearly step-up on by default, 5-minute lessons with one question each, paper trading, goal planner |
| **Long-term investor** | Lite mode, portfolio-first home | Portfolio health score and stress test, tax planner, baskets, bonds, family view, GTT stop-loss + target |
| **Active trader** | Pro mode, movers visible, hotkeys | Trade from chart, depth, bracket/OCO, position sizing by risk, journal, loss limits, command palette |
| **F&O trader** | Pro mode, lands on F&O | Option chain with Greeks, strategy builder with payoff, chance of profit and hedge-aware margin, scalper, kill switch |

The persona is chosen on first launch and can be changed in Account. Lite and Pro are the same account and the same screens at different depth.

---

## 3. Feature catalogue

Each entry gives what it does, where to find it, why it helps, and how others handle it.

### A. Protection from yourself

**A1. F&O gate that tests understanding** — *F&O tab*
- Three questions on loss odds, time decay and unlimited risk must be answered correctly, and a daily loss limit set, before F&O unlocks. Paper mode is offered as the alternative.
- **Why it helps:** SEBI's studies found 93% of individual F&O traders lost over FY22–24, 91% in FY25 and 87.7% in FY26, with an average FY26 loss of about ₹1.17 lakh; over three-quarters of loss-makers kept trading.
- **Elsewhere:** Indian brokers show the mandated risk disclosure; none found that requires a comprehension check.

**A2. Guardrails and kill switch** — *Tools → Guardrails*
- Daily loss limit, maximum orders a day, and a kill switch that blocks new intraday and F&O positions. Exits always work. Tightening applies at once; loosening a limit takes 24 hours and turning the kill switch off takes 12.
- **Why it helps:** limits set while calm hold when willpower does not. A US leverage cap cut high-leverage traders' losses by about 40% (Heimer & Simsek, 2019).
- **Elsewhere:** Zerodha has a manual Kill Switch and Nudge; a version with user-set hard limits was announced in September 2026 and may not have shipped *(unverified)*. Dhan has a kill switch *(unverified)*. Others: not found.

**A2a. Margin and square-off** — *Margin & square-off in the main menu*
- Square off one position, intraday only, losing only, or all; convert intraday to delivery or carry forward; a meter of losses against margin with the warning and square-off levels marked.
- Auto square-off rules, times and fee on one screen, plus your own earlier rules (closing time, loss per position, day profit target, margin level) that carry no fee. Choose lower intraday leverage than the firm allows.
- Elsewhere: timed square-off with a ₹20 to ₹75 fee and an 80% margin rule are common; no broker page read lets the customer set an earlier cut-off or lower leverage. Details and sources: [MARGIN_SQUAREOFF_AND_PNL.md](MARGIN_SQUAREOFF_AND_PNL.md).

**A3. Order ticket nudges** — *every order*
- Warns on concentration above 25% of the portfolio, far out-of-the-money options near expiry, naked option selling, wide bid-ask spreads, six or more trades in an hour, and three losses in a row. On a sale it asks: "Would you buy this today at this price?"
- **Why it helps:** targets the disposition effect (Odean, 1998), overtrading (Barber & Odean, 2000) and spread costs on cheap weekly options (Bryzgalova, Pavlova & Sikorskaya, 2023). Nudges inform; only the user's own limits block.
- **Elsewhere:** Zerodha Nudge covers some cases. Not found as a set elsewhere.

**A4. Automatic trading journal** — *Tools → Trading journal*
- Builds itself from trades: win rate, average win against average loss, expectancy, P&L by hour and by reason, charges paid, and written insights such as "on days with three or more trades you make less".
- **Why it helps:** shows each trader their own turnover and its cost, which is what the evidence says they underestimate.
- **Elsewhere:** Zerodha Console has P&L analytics and tags; dedicated journals are separate paid products.

**A5. Your F&O mirror** — *F&O → Pulse*
- Lifetime options result net of every charge, shown beside the SEBI base rate.
- **Elsewhere:** not found in any app reviewed.

**A6. Calm by design** — *Account → Notifications and commitments*
- Order, risk and portfolio notifications are on; price-move pushes and promotions are off unless chosen. No points, streaks, confetti, leaderboards or copy-trading. "Top movers" appear only in Pro mode, with a caution.
- **Why it helps:** in controlled experiments points raised trading by 39% and top-traded lists by 14% (Ontario Securities Commission, 2022); push notifications raised trades by 11% and risky trades by 8% (UK FCA, 2024); stocks bought off Robinhood's "Top Movers" underperformed afterwards (Barber, Huang, Odean & Schwarz, 2022).
- **Elsewhere:** Robinhood removed confetti in 2021 after regulatory action. Most apps lead with movers and send price pushes by default.

### B. Nothing hidden

**B1. All-in cost and break-even on the ticket** — *every order*
- Brokerage, STT, exchange fee, SEBI fee, stamp duty, GST and DP charge are itemised before confirming, with the price move needed to break even after a round trip. Options show maximum loss, daily time decay and spread; MTF shows interest per day.
- **Why it helps:** SEBI found loss-making intraday traders paid a further 57% of their losses as costs (FY23). Ancillary fees are a leading complaint against several brokers.
- **Elsewhere:** most offer a separate brokerage calculator or a charges link; a live break-even figure on the ticket was not found.

**B1a. MTF · Pay later** — *MTF in the main menu; "Pay later / MTF" on the order ticket in both Lite and Pro*
- Buy delivery shares paying 20% to 40% of the value; Vega funds the rest at one flat 12.99% a year. The screen shows the amount borrowed, interest per day and accrued, P&L net of interest, the margin-call price on every position, a planner comparing the same money with and without borrowing, eligible stocks with leverage, and one-tap "Take delivery" to stop interest.
- Safeguards: a borrowing cap the investor sets (default 30% of account value, enforced on every MTF order, 24 hours to raise), MTF losses count towards the daily loss limit, no interest-free teaser, MTF is never pre-selected or promoted.
- **Why it helps:** MTF is a loan that multiplies losses and charges interest daily. It is also one of a broker's main income lines (interest spread plus brokerage), so the broker gains when customers borrow more. The screen states that conflict and what Vega would earn.
- **Elsewhere:** MTF is standard at Zerodha, Groww, Upstox, Angel One and Dhan, typically 3× to 5×. Published rates conflict between sources and several brokers use slabs; Zerodha's support page states 0.04% a day (about 14.6% a year). A customer-set borrowing cap with a delay to raise it, and P&L shown after interest, were not found.
- **Simplified in the prototype:** leverage is modelled from company size, not exchange VaR and ELM; interest accrues on elapsed time; no pledge of existing holdings as margin, no forced liquidation.

**B1b. Overall profit and loss** — *Profit & loss in the main menu*
- One net figure for the whole account after every charge, by segment including mutual funds, with a day-by-day calendar and a "Total to Vega" line showing what the firm earned from you.
- Elsewhere: P&L by segment is standard; Groww reports stocks and F&O separately, Angel One shows charges without a single net figure, Zerodha's heatmap is before charges. Details and sources: [MARGIN_SQUAREOFF_AND_PNL.md](MARGIN_SQUAREOFF_AND_PNL.md).

**B2. Calculators** — *Tools → Calculators*
- Round-trip cost, position size from risk, and MTF carry cost including what a 10% fall does to the investor's own money.
- **Elsewhere:** MTF rates run from about 9.7% to 18% a year across Indian brokers; none found that shows carry cost and the effect of leverage this plainly.

**B3. Proposed pricing** — *Account → Pricing*
- ₹0 delivery; ₹15 or 0.03% an order for intraday and F&O; ₹0 direct mutual funds; no account-opening, AMC, call-and-trade, auto square-off or payment-gateway fees; MTF at 12.99% a year.

### C. Investing

**C1. Portfolio health score and stress test** — *Portfolio → Analytics*
- A 0–100 score built from diversification, single-stock weight, sector balance, business quality and volatility, each explained in a sentence. A stress test estimates the rupee loss in a 10% and 20% market fall.
- **Why it helps:** robo-style diagnostics help under-diversified investors most (D'Acunto, Prabhala & Rossi, 2019).
- **Elsewhere:** IBKR's Risk Navigator is the closest *(unverified detail)*; not found in Indian broker apps.

**C2. Tax planner** — *Portfolio → Tax*
- Tracks the ₹1.25 lakh tax-free long-term gain limit and lists gains to book and re-buy, and losses that could be set off, with the tax each would save.
- **Elsewhere:** Zerodha Console has a tax-loss harvesting report; Wealthfront and Betterment automate harvesting in the US. No India app found that covers both gain and loss harvesting as actions.

**C3. Funds, baskets, IPO, bonds, US stocks, SIPs** — *Invest*
- Direct mutual funds with index funds listed first and the fee saving shown; a SIP planner; ready baskets that show their worst historical fall beside the return and are bought in one tap; IPO application by UPI; government and corporate bonds and FDs; fractional US stocks with FX cost shown; stock SIPs; "pause, don't cancel".
- **Why it helps:** about three in four active large-cap funds trailed their benchmark over ten years (S&P SPIVA India, secondary source). Automatic yearly increases took savings rates from 3.5% to 13.6% (Thaler & Benartzi, 2004).
- **Elsewhere:** Groww is strong on funds; smallcase on baskets through partner brokers; INDmoney on US stocks; Trading 212 and M1 on recurring baskets. No single Indian app covers all of these with depth.

**C3a. Mutual fund order types, bank mandate and stock SIP** — *Invest → Mutual funds; Invest → SIP, STP, SWP; Invest → Fund orders*
- One fund sheet for a one-time purchase, SIP (from the Vega balance or by bank mandate, XSIP), withdrawal, SWP, STP and switch. Each shows the NAV date, the date units or money arrive, stamp duty, exit load, STT and a tax estimate before confirming.
- Stock SIP by amount or quantity, daily, weekly or monthly, with pause, skip and an optional bank top-up.
- Every fund order has a tracker naming each party in turn: bank, exchange platform, clearing corporation, registrar, demat.
- Elsewhere: SIPs and direct plans are standard. Groww has described STP and SWP as web-only and limited to one fund house; Zerodha Coin runs cross-fund-house STP through the bank, as Vega does. Rules, sources and what is not built: [COMMODITIES_SIP_AND_FUNDS.md](COMMODITIES_SIP_AND_FUNDS.md).

**C4. Goals and family view** — *Tools → Goals; Portfolio → Family*
- Each goal shows the monthly amount needed and whether current SIPs cover it. Family accounts link by consent with view-only or view-and-invest rights.
- **Elsewhere:** INDmoney tracks family net worth; Zerodha Console has a family view. Execution and planning together were not found.

**C5. GTT and one-tap protection** — *any stock page*
- A single GTT, or a stop-loss and target together (OCO), valid for a year. "Protect this trade" on the ticket creates the pair once the buy fills.
- **Elsewhere:** standard at Zerodha, Upstox, Angel One and Dhan (Forever orders). Robinhood Legend was reported to lack bracket and OCO orders.

### D. Trading

**D1. Stock page** — *any stock*
- Candle and line charts over six timeframes with SMA, EMA, Bollinger, VWAP and RSI; clicking the chart places a limit order, GTT or alert at that price; dashed lines show average price, open orders and alerts. Market depth (5 levels in Lite, 10 in Pro), a rules-based scorecard, financials, shareholding, peers, technical signals and news with sentiment.
- **Elsewhere:** Dhan, Upstox and Groww 915 integrate TradingView with deeper charting than this prototype. Scorecards resemble Tickertape and Trendlyne, which are paid.

**D2. Option chain** — *F&O → Option chain*
- Live prices, open-interest bars, IV and delta, with put-call ratio, max pain, ATM IV and the move the market is pricing in. B and S buttons collect legs for the builder.

**D2a. Futures** — *F&O → Futures*
- Three monthly contracts for each index and stock, with price, gap to spot and the yearly carry it implies, open interest, contract value and margin for one lot. Buy and Sell open the normal ticket with carry-forward or intraday.
- The screen and the ticket show rupees per ₹1 move and what a 1%, 2% and 5% move does to one lot as a share of margin. The ticket warns that loss is not capped and that profit and loss is settled daily. Stock futures near expiry carry a delivery warning.
- Open positions show lots, P&L and margin held. Roll moves a position to the next month in one step and shows the price gap and both sets of charges first.
- Futures count as F&O for the comprehension gate, daily loss limit, kill switch and the console's segment switch.
- **Elsewhere:** futures trading itself is standard at every broker listed here. What Vega adds is the per-move figures and a one-step rollover with its cost shown; I did not check each competitor's rollover flow, so treat that as unverified. Prices here are simulated from spot plus a 6.5% yearly carry, and margin is a flat 12% (index) or 20% (stock) rather than the exchange's SPAN figure.

**D2b. Commodities (MCX)** — *Commodities in the main menu*
- 17 futures contracts across gold, silver, crude oil, natural gas and base metals, with lot value and margin shown in the list, not only on the ticket.
- Contracts in their delivery period are marked Exit only; each position shows the days left before Vega closes it; roll to the next contract in one step with the cost shown.
- The daily loss limit and kill switch cover the evening session.
- Elsewhere: Zerodha, Upstox, Dhan, Angel One and (since late 2025) Groww offer MCX. Commodity options, NCDEX and physical delivery are offered by some of them and are not built here. Details: [COMMODITIES_SIP_AND_FUNDS.md](COMMODITIES_SIP_AND_FUNDS.md).

**D3. Strategy builder** — *F&O → Strategy builder*
- Eleven ready strategies grouped by market view. For any set of legs it shows the payoff at expiry and on a chosen date, maximum profit and loss, break-evens, chance of profit, net Greeks, and funds needed with the saving from hedging. Unlimited-risk positions are flagged. Buy legs are sent first so the hedge is in place. Any strategy can be sent to paper mode.
- **Elsewhere:** Sensibull (₹800 a month, free for Zerodha users) and Opstra (₹1,300 a month) are add-ons, per third-party sources. tastytrade is the global reference for payoff and probability on the ticket, though its mobile app lacks curve analysis.

**D4. Scalper** — *F&O → Scalper, Pro mode*
- One-tap ATM call and put orders with live positions, bound by the same loss limit and kill switch.
- **Elsewhere:** Dhan and Sahi are stronger here, with chart-based drag-and-drop stops.

**D5. Paper trading** — *top bar*
- A ₹10 lakh virtual account using the same screens and prices, marked with a purple banner.
- **Elsewhere:** thinkorswim paperMoney, moomoo and IBKR offer it globally. Not found in the mainstream Indian broker apps.

**D6. Backtester** — *Tools → Strategy backtester*
- Three rules tested over one to five years against buy-and-hold, with return, worst fall, trades and win rate. It says so when the rule fails to beat holding.
- **Elsewhere:** Streak (Zerodha) and Composer (US) are far deeper and paid.

**D7. Command palette and hotkeys** — *⌘K or /*
- Search any stock or page, or type "buy 10 infy" to open a filled ticket. B and S on a stock page in Pro mode.
- **Elsewhere:** Groww 915 and Kite have keyboard shortcuts; a typed-command palette was not found.

**D8. Order baskets and alerts** — *Tools*
- Several orders with one funds check; price alerts with a note to self.

### E. Research and AI

**E1. Plain-English screener** — *Screener*
- "Low debt IT companies with ROE above 20 and PE under 30" becomes filters, and the app shows how it read the query as removable chips.
- **Elsewhere:** Robinhood Cortex builds scans from prompts for Gold subscribers. Tickertape and Screener.in use manual filters.

**E2. Copilot** — *Copilot*
- Answers on the user's portfolio, risk, tax, company comparisons and terms, each with its data source. It declines to recommend stocks. It can prepare an order, which the user must review and place.
- **Why it helps:** chatbot stock picks underperformed analysts while investors trusted them more; users follow a chatbot whether it is honest or conflicted; regulators (SEBI, ESMA, FINRA) expect disclosure and human control.
- **Prototype note:** a rules-based engine stands in for a production language model. The design rules are what the prototype demonstrates.

**E3. Learn** — *Learn*
- Ten short lessons, one question each, and a searchable glossary. No points or streaks.
- **Elsewhere:** Zerodha Varsity is far larger. Vega's lessons are placed at the point of decision.

### F. Trust

**F1. Reliability commitments** — *Account → Reliability*
- Public status page, incident banner, post-mortem within 14 days, and an exit-only fallback page. Figures on the screen are illustrative.
- **Why it helps:** Groww settled a SEBI case over its January 2024 outage; several brokers failed on election-result day in June 2024; a Cloudflare failure in December 2025 hit four large brokers together for about two hours.

**F2. Security, UPI block, languages** — *Account; Funds*
- Two-factor login, device binding, withdrawals to a verified bank only; trading from money blocked in the bank account; a language setting covering eight languages (translations are not included in the prototype).

---

## 4. Side by side: Indian apps

● built in · ◐ partial, separate app or paid add-on · ○ not found in public material

| Feature | Vega | Zerodha | Groww | Upstox | Angel One | Dhan |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| One app, Lite and Pro by persona | ● | ◐ Kite, Console, Coin | ◐ app + 915 | ● *(unverified)* | ○ | ◐ separate Options Trader |
| All-in charges and break-even on the ticket | ● | ◐ | ◐ | ◐ | ◐ | ◐ |
| F&O comprehension check | ● | ◐ disclosure | ◐ disclosure | ◐ disclosure | ◐ disclosure | ◐ disclosure |
| User-set hard limits with delayed loosening | ● | ◐ Kill Switch, Nudge | ○ | ○ | ○ | ◐ *(unverified)* |
| Automatic journal with behaviour insights | ● | ◐ Console | ○ | ○ | ○ | ○ |
| Paper trading in the same app | ● | ○ | ○ | ○ | ○ | ○ |
| Calm notifications, no gamified engagement | ● | ◐ | ○ | ○ | ○ | ○ |
| Portfolio health score and stress test | ● | ○ | ○ | ○ | ○ | ○ |
| Tax planner (gain and loss harvesting) | ● | ◐ loss report | ○ | ○ | ○ | ○ |
| Family view and goals | ● | ◐ family view | ○ | ○ | ○ | ○ |
| Index and stock futures | ● | ● | ● | ● | ● | ● |
| Strategy builder with payoff and chance of profit | ● | ◐ Sensibull | ◐ | ◐ | ◐ | ● |
| Hedge-aware margin before a multi-leg order | ● | ● | ◐ | ◐ | ◐ | ● |
| GTT / OCO | ● | ● | ● | ● | ● | ● |
| Trade from chart, depth, hotkeys | ● | ◐ | ◐ 915 | ◐ | ◐ | ● |
| Advanced charting (TradingView-grade) | ◐ | ● | ● | ● | ● | ● |
| Chart-based scalping with drag stops | ◐ | ○ | ◐ | ○ | ○ | ● |
| API and retail algo support | ○ | ● | ◐ | ● | ● | ● |
| No-code backtester | ● | ◐ Streak | ○ | ○ | ◐ | ◐ |
| Plain-English screener | ● | ◐ | ◐ | ◐ | ◐ | ◐ |
| AI assistant, grounded and non-advisory | ● | ○ | ○ | ○ | ◐ | ○ |
| Stocks, direct funds, baskets, IPO, bonds, US stocks | ● | ◐ | ◐ | ◐ | ◐ | ◐ |
| Depth of education content | ◐ | ● Varsity | ◐ | ◐ | ◐ | ◐ |

Rows where Vega shows ◐ or ○ are deliberate: the prototype does not match TradingView charting, Dhan's or Sahi's scalping tools, Varsity's library, or any broker's API.

### Pricing

| | Vega (proposed) | Zerodha | Groww | Upstox | Angel One | Dhan |
|---|---|---|---|---|---|---|
| Delivery | ₹0 | ₹0 | 0.1% or ₹20, min ₹5 | ₹20 | 0.1% or ₹20, min ₹5 | ₹0 |
| Intraday | ₹15 or 0.03% | ₹20 or 0.03% | 0.1% or ₹20 | ₹20 or 0.1% | ₹20 or 0.1% | ₹20 or 0.03% |
| Options, per order | ₹15 | ₹20 | ₹20 | ₹20 | ₹20 | ₹20 |
| AMC | ₹0 | ₹300 + GST a year | ₹0 *(unverified)* | ₹300 + GST a year | ₹60 + GST a quarter | ₹0 |
| MTF interest | 12.99% a year | about 14.6% | 14.95% | about 18% | about 14.99% | 12.49%–15.49% |

Zerodha, Upstox, Angel One and Dhan figures were read from each broker's pricing page; Groww from its help and pricing pages.

Other Indian apps reviewed: **Fyers** (charting and API; delivery 0.3% or ₹20), **5paisa** (flat ₹20), **INDmoney** (Indian and US stocks, family net worth; shallow trading tools), **HDFC Sky, Kotak Neo, ICICI Direct** (3-in-1 bank accounts and low MTF rates; plans are complex), **Sahi** (options-first, ₹10 an order), **Paytm Money** (pricing could not be verified).

---

## 5. Side by side: global apps

| Feature | Vega | Robinhood | IBKR | thinkorswim | tastytrade | Trading 212 | eToro |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| Simple and advanced modes in one account | ● | ◐ Legend is desktop | ◐ separate apps | ○ | ○ | ○ | ○ |
| Paper trading | ● | ○ | ● | ● | ○ | ◐ | ● |
| Payoff and chance of profit before the order | ● | ◐ | ● | ● | ● | ○ | ○ |
| Natural-language scans | ● | ◐ Gold only | ◐ | ○ | ○ | ○ | ○ |
| AI assistant with sources | ● | ◐ Gold only | ◐ | ○ | ○ | ○ | ○ |
| Recurring investing into baskets | ● | ◐ | ◐ | ○ | ○ | ● Pies | ◐ |
| Tax planning tools | ● | ◐ | ◐ | ◐ | ○ | ○ | ○ |
| User-set loss limits and kill switch | ● | ○ | ◐ | ○ | ○ | ○ | ◐ copy stop-loss |
| Bracket / OCO orders | ● | ◐ gap reported | ● | ● | ● | ◐ | ◐ |
| Fractional global stocks | ● | ● | ● | ◐ | ○ | ● | ● |
| Extended or 24-hour trading | ○ | ● | ● | ● | ◐ | ○ | ◐ |
| Copy trading | ○ by choice | ○ | ○ | ○ | ○ | ○ | ● |
| Order types and algos (100+) | ○ | ○ | ● *(unverified)* | ● | ◐ | ○ | ○ |

Copy trading is left out on purpose: in an Ontario experiment it raised trading in promoted stocks by 18%, and IOSCO flagged it in 2025.

---

## 6. Where Vega is different, in six lines

1. **It is on the user's side.** Gate, guardrails, journal and mirror are designed from regulator evidence on what harms retail traders.
2. **Nothing hidden.** Every cost and the break-even move appear before the order.
3. **One app for every stage.** Lite and Pro change depth, not product.
4. **The add-ons are built in.** Strategy builder, backtester, screener, journal, tax planner and paper trading.
5. **AI that explains and never tips.** Grounded in the user's data, with sources, and it cannot place an order.
6. **Built for the bad day.** Status page, post-mortems and an exit-only fallback.

---

## 7. Evidence behind the design

| Finding | Source | Feature |
|---|---|---|
| 87.7% of individual F&O traders lost in FY26; average loss about ₹1.17 lakh; 88.5% of under-30s lost | SEBI, August 2026 (press coverage) | A1, A5 |
| 93% lost over FY22–24; over 75% of loss-makers kept trading | SEBI, September 2024 | A1, A2 |
| 71% of intraday equity traders lost in FY23; costs added 57% to losses | SEBI, July 2024 | B1, A3 |
| Most active households earned 11.4% a year against 17.9% for the market | Barber & Odean, 2000 *(figure from memory)* | A4 |
| Investors sell winners sooner than losers | Odean, 1998 *(figure from memory)* | A3 |
| 97% of persistent day traders lost money | Chague, De-Losso & Giovannetti, 2020 | A3 |
| Points raised trading 39%; top-traded lists 14% | Ontario Securities Commission, 2022 | A6 |
| Push notifications raised trades 11% and risky trades 8% | UK FCA, 2024 | A6 |
| "Top Movers" purchases underperformed over the next 20 days | Barber, Huang, Odean & Schwarz, 2022 | A6 |
| A leverage cap cut high-leverage traders' losses about 40% | Heimer & Simsek, 2019 | A2 |
| Retail favours cheap weekly options with wide spreads and loses on average | Bryzgalova, Pavlova & Sikorskaya, 2023 | A3, B1 |
| Yearly auto-increase lifted savings rates from 3.5% to 13.6% | Thaler & Benartzi, 2004 *(figure from memory)* | C3 |
| About three in four active large-cap funds trailed the index over 10 years | S&P SPIVA India (secondary source) | C3 |
| Diagnostics help under-diversified investors most | D'Acunto, Prabhala & Rossi, 2019 | C1 |
| Chatbot picks underperform yet are trusted; users follow conflicted chatbots | Xu, Xuan & Zheng, 2026; Greubel, Guhling & Herweg, 2026 | E2 |
| Regulators expect AI disclosure and human control | SEBI 2025, ESMA 2024–25, FINRA 2025 | E2 |

Figures marked "from memory" are standard citations that were not re-read for this document. The SEBI figures come from press releases and news coverage, not the full reports.

---

## 8. What is simulated or parked

- **Market data** is generated in the browser. Tickers are real NSE names; prices, fundamentals, news, funds, IPOs and bonds are sample data, and the funds and IPO issuers are fictional.
- **Orders, funds, UPI, IPO mandates and SIPs** are simulated. State is saved in the browser's local storage.
- **Margins and charges** follow published rates in simplified form. They are close enough to show the idea and are not exchange SPAN.
- **Copilot** is rules-based; a production version would use a language model with the same scope rules.
- **Parked for later:** real broker and exchange integration, KYC and onboarding, TradingView-grade charting, APIs and algo support, regional-language translations, futures and commodities, native mobile builds, accessibility audit, and app screenshots for store listings.

## Added since the first version

| Feature | What it does | Why it helps |
|---|---|---|
| DDPI | One-time authorisation so delivery sales need no T-PIN; activate from Account or the order ticket | Removes the most common reason a sale fails |
| IPO in the main menu | Apply with a UPI mandate; status updates as operations approve and allot | Two taps from anywhere |
| Help and support | Raise a request from any order with its journey attached; replies arrive in the app | No retyping; faster answers |
| Order tracker | Five steps from received to settlement, with the settlement date | Fewer "where is my order" contacts |
| Withdrawal status | Each payout with its state and bank reference | The customer can see where the money is |
| Service banners | Account status, incidents and announcements from the firm | Plain words instead of errors |

The internal console and backend systems are described in [CONSOLE_AND_BACKEND.md](CONSOLE_AND_BACKEND.md); testing in [TEST_REPORT.md](TEST_REPORT.md).
