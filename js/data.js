/* Vega prototype — static demo universe.
   Tickers are real NSE names for realism; ALL prices, fundamentals, funds, IPOs, news and
   events are simulated sample data and must not be read as real market information. */
(function () {
  // [symbol, name, sector, price, mcap ₹cr, PE, ROE %, D/E, div yield %, F&O lot]
  const raw = [
    ['RELIANCE', 'Reliance Industries', 'Energy', 1468, 1986000, 24.5, 9.1, 0.42, 0.4, 500],
    ['TCS', 'Tata Consultancy Services', 'IT', 3320, 1201000, 24.8, 49.0, 0.0, 1.9, 175],
    ['HDFCBANK', 'HDFC Bank', 'Banks', 1012, 1554000, 21.0, 14.4, 0.0, 1.1, 1100],
    ['ICICIBANK', 'ICICI Bank', 'Banks', 1438, 1027000, 19.5, 17.6, 0.0, 0.8, 700],
    ['INFY', 'Infosys', 'IT', 1612, 669000, 23.4, 29.0, 0.0, 2.7, 400],
    ['SBIN', 'State Bank of India', 'Banks', 892, 823000, 10.8, 17.0, 0.0, 1.8, 750],
    ['BHARTIARTL', 'Bharti Airtel', 'Telecom', 2085, 1250000, 38.0, 21.0, 1.2, 0.4, 475],
    ['ITC', 'ITC', 'FMCG', 418, 523000, 25.0, 28.0, 0.0, 3.4, 1600],
    ['LT', 'Larsen & Toubro', 'Infra', 3920, 539000, 33.0, 15.0, 0.9, 0.9, 175],
    ['HINDUNILVR', 'Hindustan Unilever', 'FMCG', 2410, 566000, 53.0, 20.0, 0.0, 1.8, 300],
    ['KOTAKBANK', 'Kotak Mahindra Bank', 'Banks', 2150, 427000, 22.0, 13.0, 0.0, 0.1, 400],
    ['AXISBANK', 'Axis Bank', 'Banks', 1235, 383000, 14.0, 16.0, 0.0, 0.1, 625],
    ['BAJFINANCE', 'Bajaj Finance', 'NBFC', 1042, 648000, 34.0, 19.0, 3.5, 0.5, 750],
    ['MARUTI', 'Maruti Suzuki', 'Auto', 15800, 497000, 33.0, 15.0, 0.0, 0.9, 50],
    ['M&M', 'Mahindra & Mahindra', 'Auto', 3640, 453000, 31.0, 20.0, 0.3, 0.7, 200],
    ['SUNPHARMA', 'Sun Pharmaceutical', 'Pharma', 1765, 423000, 36.0, 16.0, 0.0, 0.9, 350],
    ['DRREDDY', "Dr. Reddy's Labs", 'Pharma', 1265, 105500, 19.0, 18.0, 0.1, 0.6, 625],
    ['TITAN', 'Titan Company', 'Consumer', 3850, 342000, 82.0, 32.0, 0.6, 0.3, 175],
    ['ASIANPAINT', 'Asian Paints', 'Consumer', 2790, 268000, 62.0, 21.0, 0.1, 0.9, 250],
    ['ULTRACEMCO', 'UltraTech Cement', 'Cement', 12150, 358000, 46.0, 11.0, 0.3, 0.6, 50],
    ['NTPC', 'NTPC', 'Power', 342, 332000, 14.0, 13.0, 1.3, 2.4, 1500],
    ['POWERGRID', 'Power Grid Corp', 'Power', 278, 258000, 17.0, 18.0, 1.4, 3.2, 1900],
    ['TATAPOWER', 'Tata Power', 'Power', 398, 127000, 31.0, 11.0, 1.5, 0.6, 1450],
    ['ADANIENT', 'Adani Enterprises', 'Conglomerate', 2420, 279000, 48.0, 10.0, 1.6, 0.1, 300],
    ['TATASTEEL', 'Tata Steel', 'Metals', 176, 220000, 28.0, 8.0, 0.9, 2.0, 5500],
    ['JSWSTEEL', 'JSW Steel', 'Metals', 1120, 274000, 35.0, 9.0, 1.1, 0.3, 675],
    ['COALINDIA', 'Coal India', 'Metals', 392, 241000, 7.5, 38.0, 0.1, 6.6, 1350],
    ['WIPRO', 'Wipro', 'IT', 262, 275000, 20.0, 16.0, 0.2, 2.3, 3000],
    ['HCLTECH', 'HCL Technologies', 'IT', 1655, 449000, 26.0, 25.0, 0.1, 3.3, 350],
    ['PERSISTENT', 'Persistent Systems', 'IT', 6150, 96000, 62.0, 24.0, 0.1, 0.6, 100],
    ['ETERNAL', 'Eternal (Zomato)', 'Internet', 312, 301000, 190.0, 3.0, 0.1, 0.0, 2425],
    ['PAYTM', 'One97 Communications', 'Internet', 1180, 75000, 140.0, 2.0, 0.0, 0.0, 725],
    ['DMART', 'Avenue Supermarts', 'Retail', 3980, 259000, 92.0, 14.0, 0.0, 0.0, 150],
    ['TRENT', 'Trent', 'Retail', 4300, 153000, 95.0, 28.0, 0.4, 0.1, 100],
    ['HAL', 'Hindustan Aeronautics', 'Defence', 4620, 309000, 36.0, 26.0, 0.0, 0.8, 150],
    ['BEL', 'Bharat Electronics', 'Defence', 412, 301000, 52.0, 27.0, 0.0, 0.6, 1425],
    ['IRCTC', 'IRCTC', 'Travel', 735, 58800, 45.0, 37.0, 0.0, 1.5, 875],
    ['DIXON', 'Dixon Technologies', 'Electronics', 14900, 90000, 85.0, 32.0, 0.2, 0.1, 50],
    ['SUZLON', 'Suzlon Energy', 'Power', 58, 79000, 38.0, 30.0, 0.1, 0.0, 8000],
    ['LICI', 'Life Insurance Corp', 'Insurance', 905, 572000, 12.0, 45.0, 0.0, 1.3, 700],
  ];
  V.STOCKS = raw.map((r) => ({ s: r[0], n: r[1], sec: r[2], p: r[3], mcap: r[4], pe: r[5], roe: r[6], de: r[7], dy: r[8], lot: r[9], fno: true }));
  V.INDICES = [
    { s: 'NIFTY', n: 'NIFTY 50', p: 26850, idx: true, fno: true },
    { s: 'SENSEX', n: 'SENSEX', p: 87920, idx: true },
    { s: 'BANKNIFTY', n: 'NIFTY BANK', p: 60400, idx: true, fno: true },
    { s: 'FINNIFTY', n: 'NIFTY FIN SERVICE', p: 28650, idx: true, fno: true },
    { s: 'MIDCAP', n: 'NIFTY MIDCAP 100', p: 62300, idx: true },
    { s: 'VIX', n: 'INDIA VIX', p: 13.4, idx: true, vix: true },
  ];
  V.SMAP = {};
  V.STOCKS.concat(V.INDICES).forEach((x) => (V.SMAP[x.s] = x));

  // derived (seeded) fundamentals so every stock page is fully populated
  V.STOCKS.forEach((x) => {
    const r = V.rng(V.hash('f' + x.s));
    x.pb = +(x.pe * x.roe / 100 * (0.8 + r() * 0.4)).toFixed(1);
    x.eps = +(x.p / x.pe).toFixed(1);
    x.beta = +(0.6 + r() * 0.9).toFixed(2);
    x.revG = +(4 + r() * 22).toFixed(1); // 3Y revenue CAGR
    x.patG = +(2 + r() * 28).toFixed(1);
    x.opm = +(8 + r() * 28).toFixed(1);
    const prom = Math.round(26 + r() * 44), fii = Math.round(8 + r() * 22), dii = Math.round(6 + r() * 18);
    x.sh = { Promoters: prom, FII: fii, DII: dii, Public: Math.max(2, 100 - prom - fii - dii) };
    const rev0 = (x.mcap / x.pe) * (100 / x.opm) * 0.6;
    x.fin = [4, 3, 2, 1, 0].map((i) => { const g = Math.pow(1 + x.revG / 100, -i) * (0.94 + r() * 0.12); return { y: 'FY' + (26 - i), rev: Math.round(rev0 * g), pat: Math.round((x.mcap / x.pe) * Math.pow(1 + x.patG / 100, -i) * (0.9 + r() * 0.2)) }; });
    x.about = `${x.n} is a ${x.mcap > 100000 ? 'large-cap' : x.mcap > 30000 ? 'mid-cap' : 'small-cap'} company in the ${x.sec} sector, listed on NSE and BSE.`;
  });

  V.SECTORS = [...new Set(V.STOCKS.map((s) => s.sec))];

  // Mutual funds — fictional schemes (direct plans, zero commission)
  V.FUNDS = [
    { id: 'mf1', n: 'Banyan Nifty 50 Index Fund', cat: 'Index', r1: 11.8, r3: 13.9, r5: 15.2, er: 0.1, aum: 18400, risk: 'Very high', stars: 5, nav: 214.6 },
    { id: 'mf2', n: 'Sahyadri Flexi Cap Fund', cat: 'Flexi cap', r1: 16.4, r3: 19.8, r5: 21.3, er: 0.58, aum: 84200, risk: 'Very high', stars: 5, nav: 88.4 },
    { id: 'mf3', n: 'Kaveri Small Cap Fund', cat: 'Small cap', r1: 9.2, r3: 24.6, r5: 31.0, er: 0.64, aum: 31800, risk: 'Very high', stars: 4, nav: 176.2 },
    { id: 'mf4', n: 'Nilgiri Mid Cap Opportunities', cat: 'Mid cap', r1: 14.1, r3: 22.2, r5: 26.4, er: 0.71, aum: 42900, risk: 'Very high', stars: 4, nav: 132.9 },
    { id: 'mf5', n: 'Banyan Nifty Next 50 Index', cat: 'Index', r1: 8.6, r3: 17.4, r5: 18.8, er: 0.25, aum: 6900, risk: 'Very high', stars: 4, nav: 61.7 },
    { id: 'mf6', n: 'Ganga Balanced Advantage', cat: 'Hybrid', r1: 10.2, r3: 12.8, r5: 13.6, er: 0.74, aum: 96300, risk: 'High', stars: 4, nav: 47.3 },
    { id: 'mf7', n: 'Aravalli ELSS Tax Saver', cat: 'ELSS', r1: 13.5, r3: 17.9, r5: 20.1, er: 0.62, aum: 24100, risk: 'Very high', stars: 4, nav: 109.5 },
    { id: 'mf8', n: 'Vindhya Liquid Fund', cat: 'Debt', r1: 6.9, r3: 6.6, r5: 5.8, er: 0.15, aum: 51200, risk: 'Low', stars: 5, nav: 3402.1 },
    { id: 'mf9', n: 'Vindhya Corporate Bond Fund', cat: 'Debt', r1: 8.1, r3: 7.4, r5: 6.9, er: 0.32, aum: 28800, risk: 'Moderate', stars: 4, nav: 31.4 },
    { id: 'mf10', n: 'Konkan Gold ETF FoF', cat: 'Gold', r1: 48.2, r3: 29.4, r5: 19.6, er: 0.18, aum: 5400, risk: 'High', stars: 4, nav: 38.2 },
    { id: 'mf11', n: 'Deccan US Tech 100 FoF', cat: 'International', r1: 21.6, r3: 27.3, r5: 19.9, er: 0.22, aum: 7700, risk: 'Very high', stars: 4, nav: 44.9 },
    { id: 'mf12', n: 'Sahyadri Large & Mid Cap', cat: 'Large & mid', r1: 12.9, r3: 18.6, r5: 20.7, er: 0.55, aum: 19300, risk: 'Very high', stars: 3, nav: 72.8 },
  ];

  // Thematic baskets (ready-made, rebalanced portfolios)
  V.BASKETS = [
    { id: 'b1', n: 'India Core 10', d: 'Ten large, profitable leaders — a simple long-term core.', risk: 'Moderate', items: { RELIANCE: 12, HDFCBANK: 14, ICICIBANK: 12, TCS: 10, INFY: 9, BHARTIARTL: 10, ITC: 8, LT: 9, SBIN: 8, HINDUNILVR: 8 } },
    { id: 'b2', n: 'Make in India & Defence', d: 'Manufacturing, electronics and defence order-book plays.', risk: 'High', items: { HAL: 22, BEL: 22, DIXON: 16, LT: 20, 'M&M': 20 } },
    { id: 'b3', n: 'Dividend Aristocrats', d: 'High, steady dividend payers for regular income.', risk: 'Low', items: { COALINDIA: 22, ITC: 22, POWERGRID: 20, NTPC: 18, HCLTECH: 18 } },
    { id: 'b4', n: 'Digital India', d: 'IT services plus consumer-internet platforms.', risk: 'High', items: { TCS: 22, INFY: 20, PERSISTENT: 16, ETERNAL: 22, PAYTM: 10, HCLTECH: 10 } },
    { id: 'b5', n: 'Energy Transition', d: 'Power generation, grid and renewables.', risk: 'High', items: { NTPC: 22, TATAPOWER: 24, POWERGRID: 20, SUZLON: 14, RELIANCE: 20 } },
    { id: 'b6', n: 'Banking Leaders', d: 'Private and public sector banking majors.', risk: 'Moderate', items: { HDFCBANK: 28, ICICIBANK: 24, SBIN: 18, KOTAKBANK: 14, AXISBANK: 16 } },
  ];

  // IPOs — fictional issuers
  V.IPOS = [
    { id: 'ipo1', n: 'Meghdoot Cloud Systems', st: 'Open', band: [412, 434], lot: 34, size: 1840, sub: 6.4, close: 2, about: 'Cloud infrastructure and managed services provider.' },
    { id: 'ipo2', n: 'Saffron Foods', st: 'Open', band: [118, 124], lot: 120, size: 620, sub: 2.1, close: 1, about: 'Packaged spices and ready-to-cook brand.' },
    { id: 'ipo3', n: 'Udaan Aerostructures', st: 'Upcoming', band: [760, 800], lot: 18, size: 3100, sub: 0, close: 9, about: 'Precision aerospace component manufacturer.' },
    { id: 'ipo4', n: 'Triveni Green Energy', st: 'Upcoming', band: [96, 101], lot: 148, size: 2400, sub: 0, close: 14, about: 'Utility-scale solar developer.' },
    { id: 'ipo5', n: 'Lotus Diagnostics', st: 'Listed', band: [540, 568], lot: 26, size: 980, sub: 38.2, close: -6, gain: 21.4, about: 'Pathology and imaging chain.' },
  ];

  V.BONDS = [
    { id: 'bd1', n: '7.10% Govt. Security 2034', type: 'G-Sec', y: 6.92, min: 10000, mat: '8 yrs', rate: 'Sovereign' },
    { id: 'bd2', n: '91-day Treasury Bill', type: 'T-Bill', y: 6.38, min: 10000, mat: '91 days', rate: 'Sovereign' },
    { id: 'bd3', n: 'State Dev. Loan — Maharashtra 2036', type: 'SDL', y: 7.34, min: 10000, mat: '10 yrs', rate: 'Sovereign' },
    { id: 'bd4', n: 'Northwind Housing Finance NCD', type: 'Corporate', y: 8.65, min: 10000, mat: '3 yrs', rate: 'AAA' },
    { id: 'bd5', n: 'Harbour Small Finance Bank FD', type: 'FD', y: 8.1, min: 5000, mat: '18 mo', rate: 'DICGC ₹5L' },
    { id: 'bd6', n: 'Evergreen Infra Trust InvIT bond', type: 'Corporate', y: 9.2, min: 100000, mat: '5 yrs', rate: 'AA+' },
  ];

  V.GLOBAL = [
    { s: 'AAPL', n: 'Apple', p: 268.4, ch: 0.8 }, { s: 'MSFT', n: 'Microsoft', p: 512.2, ch: -0.3 }, { s: 'NVDA', n: 'NVIDIA', p: 188.6, ch: 2.1 },
    { s: 'GOOGL', n: 'Alphabet', p: 301.9, ch: 0.5 }, { s: 'AMZN', n: 'Amazon', p: 246.3, ch: -0.9 }, { s: 'TSLA', n: 'Tesla', p: 438.7, ch: 3.4 },
    { s: 'VOO', n: 'S&P 500 ETF', p: 628.1, ch: 0.2 }, { s: 'QQQ', n: 'Nasdaq 100 ETF', p: 611.5, ch: 0.6 },
  ];
  V.USDINR = 89.6;

  V.LESSONS = [
    { id: 'l1', track: 'Start here', t: 'What actually happens when you buy a share', m: 3, body: 'When you buy a share you become a part-owner of the company. Your order goes to the exchange, is matched with a seller, and the shares reach your demat account on T+1. Your money is only as safe as the business is good — price is what you pay, the business is what you get.', q: { q: 'When do shares bought today reach your demat?', a: ['Instantly', 'Next trading day (T+1)', 'After a week'], c: 1 } },
    { id: 'l2', track: 'Start here', t: 'SIPs and why boring wins', m: 4, body: 'A SIP invests a fixed amount at a fixed interval. You buy more units when prices are low and fewer when they are high, and — more importantly — you stay invested without needing to decide every month. Automation beats willpower.', q: { q: 'The main benefit of a SIP is…', a: ['Guaranteed returns', 'Discipline and averaging', 'No taxes'], c: 1 } },
    { id: 'l3', track: 'Start here', t: 'Index funds vs picking stocks', m: 4, body: 'Most actively managed large-cap funds trail their index over 5–10 years after fees. A low-cost index fund guarantees you the market return minus a tiny fee. Use it as the core; pick stocks only with money you can afford to be wrong about.', q: { q: 'A sensible "core" holding for most investors is…', a: ['A low-cost index fund', 'Weekly options', 'One favourite stock'], c: 0 } },
    { id: 'l4', track: 'Orders', t: 'Market, limit, stop-loss — in plain words', m: 5, body: 'Market = buy now at whatever price is available. Limit = buy only at my price or better. Stop-loss = if price falls to X, sell so the loss stops there. GTT keeps a trigger alive for up to a year without you watching the screen.', q: { q: 'Which order guarantees price but not execution?', a: ['Market', 'Limit', 'Stop-loss market'], c: 1 } },
    { id: 'l5', track: 'Orders', t: 'The true cost of a trade', m: 4, body: 'Brokerage is only one part. STT, exchange charges, stamp duty, GST and DP charges add up — and they are paid whether you win or lose. Vega shows the all-in cost and the break-even price before every order.', q: { q: 'Charges are paid…', a: ['Only on profits', 'On every trade', 'Only on losses'], c: 1 } },
    { id: 'l6', track: 'Risk', t: 'Position sizing: the 1% rule', m: 5, body: 'Decide how much you are willing to lose on one idea (many traders cap it at 1% of capital), divide by the distance to your stop-loss, and that is your quantity. Sizing — not stock picking — is what keeps you in the game.', q: { q: 'With ₹2,00,000 capital, 1% risk and a ₹20 stop distance, quantity is…', a: ['100', '1,000', '10'], c: 0 } },
    { id: 'l7', track: 'Risk', t: 'Diversification without diworsification', m: 4, body: 'Ten stocks in one sector is one bet, not ten. Spread across sectors and asset classes; watch the weight of your single largest holding. Vega\'s Portfolio Health score flags concentration for you.', q: { q: 'Five bank stocks give you…', a: ['Full diversification', 'Mostly one sector bet', 'No risk'], c: 1 } },
    { id: 'l8', track: 'F&O', t: 'Why most option buyers lose', m: 6, body: 'An option loses value every day (theta) and needs the move to happen fast and far enough. SEBI\'s studies found roughly nine in ten individual F&O traders lose money. If you trade options, define your maximum loss first and prefer spreads over naked positions.', q: { q: 'Theta means an option…', a: ['Gains value daily', 'Loses time value daily', 'Never changes'], c: 1 } },
    { id: 'l9', track: 'F&O', t: 'Reading a payoff chart', m: 5, body: 'The payoff chart shows profit or loss at expiry for every possible price. The flat parts are your capped profit or loss; where the line crosses zero is your break-even. Never place a multi-leg trade without looking at it.', q: { q: 'Break-even is where the payoff line…', a: ['Is highest', 'Crosses zero', 'Is flat'], c: 1 } },
    { id: 'l10', track: 'Tax', t: 'Capital gains tax in 5 minutes', m: 5, body: 'Equity sold within 12 months: short-term gains taxed at 20%. Held longer: long-term gains taxed at 12.5% above ₹1.25 lakh a year. Losses can be set off against gains — harvesting them before 31 March can lower your tax bill.', q: { q: 'LTCG on equity is tax-free up to…', a: ['₹1.25 lakh a year', '₹10 lakh a year', 'Nothing'], c: 0 } },
  ];

  V.GLOSSARY = {
    delta: 'Delta — how much an option\'s price moves when the underlying moves ₹1. A 0.5 delta call gains about ₹0.50 for a ₹1 rise.',
    gamma: 'Gamma — how fast delta itself changes. High near the strike and near expiry; it is why expiry-day moves are violent.',
    theta: 'Theta — the value an option loses each day just from time passing. Buyers pay theta; sellers collect it.',
    vega: 'Vega — how much an option\'s price changes for a 1-point change in implied volatility.',
    iv: 'Implied volatility — the market\'s expectation of future movement, backed out of option prices. High IV = expensive options.',
    pcr: 'Put-call ratio — total put open interest ÷ total call open interest. Above ~1.2 is often read as bullish (put writers confident), below ~0.7 as bearish.',
    'max pain': 'Max pain — the strike at which option buyers collectively lose the most at expiry. Prices sometimes gravitate there near expiry.',
    straddle: 'Straddle — buying (or selling) a call and a put at the same strike. Long straddles profit from big moves either way; short straddles from calm markets, with unlimited risk.',
    'iron condor': 'Iron condor — sell an OTM call and put, buy further OTM ones as protection. Limited profit, limited loss, wins if the market stays in a range.',
    gtt: 'GTT (Good Till Triggered) — an instruction that sits with the broker for up to a year and places your order when the trigger price is hit.',
    mtf: 'MTF (Margin Trading Facility) — buy delivery shares paying only part upfront; the broker funds the rest and charges daily interest. Leverage magnifies losses too.',
    sip: 'SIP — investing a fixed amount at regular intervals. Builds the habit and averages your purchase cost.',
    xirr: 'XIRR — your annualised return taking the timing of every deposit and withdrawal into account. The honest way to measure performance.',
    'stop loss': 'Stop-loss — a standing order that exits your position if price moves against you by a set amount, so one bad trade cannot become a disaster.',
    oi: 'Open interest — the number of option or futures contracts outstanding. Rising OI with rising price suggests fresh long positions.',
    span: 'SPAN margin — exchange-mandated margin for derivatives based on worst-case scenarios. Hedged positions need far less than naked ones.',
  };

  // sample headlines (templated, illustrative only)
  V.newsFor = (sym) => {
    const x = V.SMAP[sym]; const r = V.rng(V.hash('n' + sym + new Date().getDate()));
    const T = [
      ['pos', `${x.n} wins new ${x.sec.toLowerCase()} orders; management guides for steady margins`],
      ['pos', `Brokerages raise ${x.s} target after stronger-than-expected quarterly volumes`],
      ['neu', `${x.n} board to consider fund-raising plan next week`],
      ['neg', `${x.s} slips as input costs weigh on ${x.sec.toLowerCase()} sector outlook`],
      ['neu', `${x.n} announces leadership change in its core business`],
      ['pos', `${x.s}: promoter group increases stake via open-market purchase`],
      ['neg', `Analysts flag slowing growth at ${x.n}; valuation seen as stretched`],
      ['neu', `${x.sec} sector: regulator proposes revised disclosure norms`],
    ];
    const out = []; const used = new Set();
    while (out.length < 4) { const i = Math.floor(r() * T.length); if (used.has(i)) continue; used.add(i); out.push({ sent: T[i][0], t: T[i][1], ago: Math.floor(1 + r() * 20) + 'h ago', src: ['Sample Wire', 'Demo Markets', 'Illustrative News'][Math.floor(r() * 3)] }); }
    return out;
  };

  V.eventsList = () => {
    const d = (n) => { const t = new Date(); t.setDate(t.getDate() + n); return t; };
    return [
      { d: d(0), t: 'RBI policy minutes', k: 'Macro' }, { d: d(1), t: 'Saffron Foods IPO closes', k: 'IPO' },
      { d: d(3), t: 'NIFTY weekly expiry', k: 'F&O' }, { d: d(5), t: 'ITC ex-dividend ₹6.50', k: 'Dividend', s: 'ITC' },
      { d: d(8), t: 'CPI inflation data', k: 'Macro' }, { d: d(21), t: 'TCS Q3 results', k: 'Results', s: 'TCS' },
      { d: d(24), t: 'INFY Q3 results', k: 'Results', s: 'INFY' }, { d: d(27), t: 'HDFCBANK Q3 results', k: 'Results', s: 'HDFCBANK' },
    ];
  };
})();
