/* Vega prototype — Copilot (explains, never advises), Learn, Account, Why Vega comparison */
(function () {
  const F = V.fmt, ui = V.ui, S = V.store;

  // ================= Copilot =================
  const SUG = ['How is my portfolio doing?', 'Where is my risk concentrated?', 'Compare TCS and INFY', 'Explain theta', 'Find low debt stocks with high ROE', 'How can I save tax this year?', 'Buy 5 RELIANCE', 'What should I buy?'];
  const findSyms = (t) => { const s = t.toLowerCase(); return V.STOCKS.filter((x) => new RegExp('\\b' + x.s.toLowerCase().replace(/[&]/g, '\\&') + '\\b').test(s) || (x.n.split(' ')[0].length > 3 && s.includes(x.n.split(' ')[0].toLowerCase()))).map((x) => x.s); };
  const src = (t) => `<div class="src">${V.icon('info', 12)} Based on: ${t}. Explains facts; not investment advice.</div>`;
  function answer(text) {
    const t = text.toLowerCase(), sy = findSyms(text), sm = S.sum(), hl = S.health();
    const ord = t.match(/\b(buy|sell)\b\s+(\d+)?/);
    if (ord && sy.length) { const q = +ord[2] || 1, p = V.mkt.q(sy[0]).ltp; return `I've prepared this order — nothing is placed until you review and confirm it yourself.<table><tr><th>${ord[1] === 'buy' ? 'Buy' : 'Sell'}</th><td>${q} × ${sy[0]}</td></tr><tr><th>Approx. value</th><td>${F.inr(q * p, 0)}</td></tr></table><button class="btn sm ${ord[1] === 'buy' ? 'buy' : 'sell'}" data-act="${ord[1]}" data-id="${sy[0]}">Review order ticket</button>${src('live price')}`; }
    if (/what should i (buy|sell)|recommend|which stock|tip|multibagger|best stock|should i (buy|sell)/.test(t)) return `I can't tell you what to buy or sell — I'm not a registered investment adviser, and research shows chatbot stock picks underperform while people trust them too much.<br><br>What I can do: <a href="#/screener">screen stocks by facts you choose</a>, explain any company's numbers, check your portfolio's risk, or walk you through how an <a href="#/invest">index-fund SIP</a> works.${src('Vega scope policy')}`;
    if (/compare|vs\b|versus/.test(t) && sy.length >= 2) { const [a, b] = sy.map((s) => V.SMAP[s]); const row = (l, f) => `<tr><th>${l}</th><td>${f(a)}</td><td>${f(b)}</td></tr>`; return `<b>${a.s} vs ${b.s}</b><table><tr><th></th><th>${a.s}</th><th>${b.s}</th></tr>${row('Price', (x) => F.inr(V.mkt.q(x.s).ltp))}${row('Market cap', (x) => F.cr(x.mcap))}${row('P/E', (x) => x.pe)}${row('ROE', (x) => x.roe + '%')}${row('Debt/equity', (x) => x.de)}${row('Dividend yield', (x) => x.dy + '%')}${row('Profit growth 3Y', (x) => x.patG + '%')}${row('1Y return', (x) => F.pct(V.mkt.ret(x.s, 250), 1))}</table>${a.pe < b.pe ? a.s : b.s} is cheaper on earnings; ${a.roe > b.roe ? a.s : b.s} earns more on its capital. Which matters more depends on your view of their growth.${src('company fundamentals and price history (sample data)')}`; }
    if (/tax|harvest|ltcg|stcg/.test(t)) { const x = S.tax(); return `<b>Your tax picture (estimate)</b><table><tr><th>Unrealised short-term</th><td>${F.sinr(x.stU, 0)}</td></tr><tr><th>Unrealised long-term</th><td>${F.sinr(x.ltU, 0)}</td></tr><tr><th>Realised this FY</th><td>${F.sinr(x.real, 0)}</td></tr></table>Long-term gains up to ₹1.25 lakh a year are tax-free, so booking and re-buying long-term winners resets your cost for free. ${x.harvest.length ? `You also have ${x.harvest.length} holding(s) in loss that could offset gains.` : ''} <a href="#/portfolio/tax">Open the tax planner →</a>${src('your holdings; FY 2025-26 equity tax rules')}`; }
    if (/risk|diversif|concentrat|safe|exposure/.test(t) && hl) return `<b>Portfolio health: ${hl.score}/100</b><br>${hl.parts.map(([n, v, d]) => `• ${n}: ${d} — ${v > 0.66 ? 'good' : v > 0.4 ? 'okay' : 'needs attention'}`).join('<br>')}<br><br>In a 20% market fall, your stocks would lose roughly ${F.inr(S.holdVal() * 0.2 * hl.beta, 0)} (beta ${hl.beta.toFixed(2)}). <a href="#/portfolio/analytics">See the stress test →</a>${src('your holdings, sector map, beta')}`;
    if (/portfolio|holding|how am i|my pnl|my p&l|net worth/.test(t)) { const hs = S.book().holdings.map((h) => ({ s: h.s, p: ((V.mkt.q(h.s).ltp - h.avg) / h.avg) * 100 })).sort((a, b) => b.p - a.p); return `<b>Your account: ${F.inr(sm.total, 0)}</b><br>Stocks ${F.inr(sm.hv, 0)} · funds ${F.inr(sm.mf, 0)} · cash ${F.inr(sm.cash, 0)}.<br>Overall return on stocks: <b class="${F.cls(sm.pnl)}">${F.sinr(sm.pnl, 0)} (${F.pct(sm.pnlp)})</b>; today <b class="${F.cls(sm.day)}">${F.sinr(sm.day, 0)}</b>.${hs.length ? `<br>Best: ${hs[0].s} (${F.pct(hs[0].p, 1)}). Weakest: ${hs[hs.length - 1].s} (${F.pct(hs[hs.length - 1].p, 1)}).` : ''}${src('your holdings and live prices')}`; }
    if (/find|screen|stocks with|show me|list/.test(t)) { const rows = V.screen(text), lab = V.screenLabels(V.screenF()); return rows.length && lab.length ? `I read that as: <b>${lab.join(' · ')}</b>.<br>${rows.length} matches. Top by market cap:<table><tr><th>Stock</th><th>P/E</th><th>ROE</th><th>D/E</th></tr>${rows.slice(0, 6).map((r) => `<tr><td><a href="#/stock/${r.s}">${r.s}</a></td><td>${r.pe}</td><td>${r.roe}%</td><td>${r.de}</td></tr>`).join('')}</table><a href="#/screener">Open in screener →</a>${src('screener filters shown above')}` : `I couldn't turn that into filters. Try something like “low debt IT stocks with ROE above 20”.`; }
    const gk = Object.keys(V.GLOSSARY).find((k) => t.includes(k)); if (gk) return `${V.GLOSSARY[gk]}<br><br><a href="#/learn">More in Learn →</a>${src('Vega glossary')}`;
    if (sy.length) { const x = V.SMAP[sy[0]], q = V.mkt.q(x.s), ns = V.newsFor(x.s); return `<b>${x.n}</b> is at ${F.inr(q.ltp)} (${F.pct(q.chgp)} today, ${F.pct(V.mkt.ret(x.s, 22), 1)} this month vs NIFTY ${F.pct(V.mkt.ret('NIFTY', 22), 1)}).<br>P/E ${x.pe}, ROE ${x.roe}%, debt/equity ${x.de}, profit growth ${x.patG}% a year.<br>Recent headline: “${V.esc(ns[0].t)}” (${ns[0].src}).<br><a href="#/stock/${x.s}">Open ${x.s} →</a>${src('price data, fundamentals, sample headlines')}`; }
    return `I can help with: your portfolio and risk, comparing companies, explaining terms (try “explain theta”), finding stocks by facts, and preparing an order for you to review. I don't give buy or sell recommendations.`;
  }
  function ask(text) { text = text.trim(); if (!text) return; const c = V.state.chat; c.push({ r: 'u', h: V.esc(text) }); c.push({ r: 'a', h: answer(text) }); V.state.chat = c.slice(-30); S.save(); }
  V.views.copilot = {
    render() {
      if (V.copilotAsk) { const q = V.copilotAsk; V.copilotAsk = null; ask(q); }
      const c = V.state.chat;
      return `<div class="page"><div class="page-h"><div class="grow"><h1>${V.icon('spark', 22)} Copilot</h1><p>Answers from your own data, with sources. It explains — it never tips, and never places an order without you.</p></div>${c.length ? `<button class="btn sm" data-act="cpClear">Clear</button>` : ''}</div>
        <div class="chat"><div class="chat-log" id="cp-log">${c.length ? c.map((m) => `<div class="msg ${m.r}">${m.h}</div>`).join('') : `<div class="msg a">Hello. Ask me about your portfolio, a company, or a term you've seen. Some ideas:<div class="chips" style="margin-top:10px">${SUG.map((s) => `<button class="chip" data-act="cpAsk" data-q="${V.esc(s)}">${s}</button>`).join('')}</div></div>`}</div>
        <form class="chat-in" data-sub="cpSend"><input class="inp" id="cp-in" placeholder="Ask about your portfolio, a stock, or a term…" autocomplete="off"><button class="btn primary" aria-label="Send">${V.icon('send', 16)}</button></form>
        <div class="small muted" style="margin-top:6px">Prototype: a rules-based engine stands in for the production LLM. Design rules shown here — grounded answers, cited sources, no recommendations, confirm-before-order — follow SEBI, ESMA and FINRA guidance on AI in investing.</div></div></div>`;
    },
    mount() { const l = document.getElementById('cp-log'); if (l) l.scrollTop = l.scrollHeight; },
  };
  V.actions.cpSend = () => { const i = document.getElementById('cp-in'); ask(i.value); V.app.refresh(); const n = document.getElementById('cp-in'); if (n) n.focus(); };
  V.actions.cpAsk = (d) => { ask(d.q); V.app.refresh(); };
  V.actions.cpClear = () => { V.state.chat = []; S.save(); V.app.refresh(); };

  // ================= Learn =================
  let open = null, gq = '';
  V.views.learn = {
    render() {
      const done = V.state.lessons, n = Object.keys(done).length, tracks = [...new Set(V.LESSONS.map((l) => l.track))];
      const gl = Object.entries(V.GLOSSARY).filter(([k, v]) => !gq || k.includes(gq.toLowerCase()) || v.toLowerCase().includes(gq.toLowerCase()));
      return `<div class="page"><div class="page-h"><div class="grow"><h1>Learn</h1><p>Short lessons, one question each. No points, no streaks — just what you need before you need it.</p></div><div class="row">${V.ring((n / V.LESSONS.length) * 100, 50, n)}<span class="small muted">of ${V.LESSONS.length}<br>done</span></div></div>
        <div class="g21"><div class="stack">${tracks.map((t) => `<div class="card"><div class="card-h"><h3>${t}</h3></div>${V.LESSONS.filter((l) => l.track === t).map((l) => `<div><div class="li click" data-act="lnOpen" data-id="${l.id}"><span class="badge ${done[l.id] ? 'ok' : ''}">${done[l.id] ? V.icon('check', 12) : l.m + ' min'}</span><div class="t"><b>${V.esc(l.t)}</b></div>${V.icon('chev', 15)}</div>${open === l.id ? `<div class="card flat" style="margin:4px 0 10px"><p style="line-height:1.6">${V.esc(l.body)}</p><div class="hr"></div><b>${V.esc(l.q.q)}</b><div class="chips" style="margin-top:8px">${l.q.a.map((a, j) => `<button class="chip" data-act="lnAns" data-id="${l.id}" data-j="${j}">${V.esc(a)}</button>`).join('')}</div></div>` : ''}</div>`).join('')}</div>`).join('')}</div>
          <div class="card" style="align-self:start"><div class="card-h"><h3>Glossary</h3></div><input class="inp" id="gl-q" placeholder="Search a term…" value="${V.esc(gq)}" data-inp="lnGloss"><div style="margin-top:10px">${gl.map(([k, v]) => `<div class="li"><div class="t"><b style="text-transform:capitalize">${k}</b><small style="white-space:normal">${V.esc(v.split('—')[1] || v)}</small></div></div>`).join('') || '<div class="small muted">No match</div>'}</div></div></div></div>`;
    },
  };
  V.actions.lnOpen = (d) => { open = open === d.id ? null : d.id; V.app.refresh(); };
  V.actions.lnAns = (d) => { const l = V.LESSONS.find((x) => x.id === d.id); if (+d.j === l.q.c) { V.state.lessons[l.id] = 1; S.save(); open = null; V.toast('<b>Correct</b><br>Lesson complete.', 'ok'); V.app.refresh(); } else V.toast('Not quite — read it once more.', 'warn'); };
  V.actions.lnGloss = (d, el) => { gq = el.value; V.app.refresh(); };

  // ================= Account =================
  V.views.profile = {
    render() {
      const st = V.state, np = st.notifPrefs;
      const persona = { beginner: 'Just starting', investor: 'Long-term investor', trader: 'Active trader', fno: 'F&O trader' }[st.persona] || 'Not set';
      return `<div class="page"><div class="page-h"><div class="avatar" style="width:48px;height:48px">DU</div><div><h1>Demo User</h1><p>Client ID VG00042 · ${persona}</p></div></div>
        <div class="g2">
          ${V.pwa.standalone() ? '' : `<div class="card"><div class="card-h"><h3>Vega on your phone</h3>${V.pwa.btn()}</div><p class="small muted">Install Vega to your home screen. It opens full screen like any app and works offline.</p></div>`}${V.link ? V.link.ddpiCard() : ''}<div class="card"><div class="card-h"><h3>Experience</h3></div><div class="stack"><div class="row sp"><div><b>Mode</b><br><small class="muted">Lite keeps things simple; Pro shows depth, Greeks, advanced orders and hotkeys</small></div>${ui.seg([['lite', 'Lite'], ['pro', 'Pro']], st.mode, 'setMode')}</div><div class="row sp"><div><b>Theme</b></div>${ui.seg([['dark', 'Dark'], ['light', 'Light']], st.theme, 'pfTheme')}</div><div class="row sp"><div><b>Language</b><br><small class="muted">Full app including risk disclosures</small></div><select class="inp" style="width:auto" data-chg="pfLang" aria-label="Language">${['English', 'हिन्दी', 'मराठी', 'ગુજરાતી', 'தமிழ்', 'తెలుగు', 'বাংলা', 'ಕನ್ನಡ'].map((l) => `<option ${st.lang === l ? 'selected' : ''}>${l}</option>`).join('')}</select></div><button class="btn sm" data-act="pfPersona">Change what Vega is set up for</button></div></div>
          <div class="card"><div class="card-h"><h3>Notifications</h3><span class="badge ok">Calm by default</span></div>${[['orders', 'Order updates', 'Fills, rejections, GTT triggers'], ['risk', 'Risk alerts', 'Loss limit, margin shortfall, expiry'], ['portfolio', 'Portfolio events', 'Dividends, results, corporate actions in what you hold'], ['price', 'Price-move pushes', 'Off by default — shown to increase impulsive trading'], ['promo', 'Offers and product news', 'Off by default']].map(([k, t, s]) => `<div class="li"><div class="t"><b>${t}</b><small>${s}</small></div>${ui.sw(np[k], 'pfNotif', `data-k="${k}"`)}</div>`).join('')}</div>
          <div class="card"><div class="card-h"><h3>${V.icon('lock')} Security</h3><span class="badge ok">Strong</span></div>${[['Two-factor login', 'TOTP authenticator · on'], ['Device binding', 'This device + 1 other trusted'], ['Biometric approval for withdrawals', 'On'], ['Withdrawals only to verified bank', 'HDFC Bank ••••4821'], ['Active sessions', '2 · sign out others any time']].map(([t, s]) => `<div class="li"><div class="t"><b>${t}</b><small>${s}</small></div>${V.icon('check', 16)}</div>`).join('')}</div>
          <div class="card"><div class="card-h"><h3>Behind the app</h3><a class="btn sm" href="${VB.env.console ? VB.env.console + '/' : 'console/'}" target="_blank" rel="noopener">Open console</a></div><p class="small muted">Prototype only: the internal console for sales, service, operations and risk. Everything you do here shows up there, step by step. <a href="${VB.env.tests ? VB.env.tests + '/tests/' : 'tests/'}" target="_blank" rel="noopener">Test suite</a></p></div>
          <div class="card"><div class="card-h"><h3>Reliability</h3><span class="badge ok">All systems normal</span></div><div class="g3" style="gap:10px"><div>${ui.kpi('Uptime, 90 days', '99.98%')}</div><div>${ui.kpi('Median order time', '38 ms')}</div><div>${ui.kpi('Incidents, 90 days', '1')}</div></div><div class="hr"></div><div class="stack s small"><p><b>Public status page</b> with a live incident banner in the app and a written post-mortem within 14 days.</p><p><b>Exit-only fallback:</b> if the main app is degraded, a separate lightweight page still lets you close positions and cancel orders.</p><p class="muted">Figures are illustrative for the prototype.</p></div></div>
          <div class="card"><div class="card-h"><h3>Pricing</h3><span class="badge info">Proposed</span></div>${[['Delivery (stocks, ETFs)', '₹0'], ['Intraday & F&O', '₹15 or 0.03% per order, whichever is lower'], ['Mutual funds (direct)', '₹0, no commission'], ['Account opening & AMC', '₹0'], ['MTF interest', '12.99% a year, shown per day on the ticket'], ['Call & trade, auto square-off, payment gateway', '₹0 — no ancillary fees']].map(([a, b]) => `<div class="dl"><span>${a}</span><b class="r">${b}</b></div>`).join('')}<div class="small muted" style="margin-top:6px">Statutory charges are passed through at cost and itemised on every order.</div></div>
          <div class="card"><div class="card-h"><h3>Our commitments</h3></div><div class="stack s small">${['No points, streaks, confetti or leaderboards for trading.', 'No “top traded” lists pushed at you; movers are opt-in in Pro mode.', 'No copy-trading and no tips. Copilot explains, never recommends.', 'Every cost in rupees before you confirm.', 'Your limits bind us too: we will not nudge you to raise them.'].map((t) => `<div class="row" style="align-items:flex-start">${V.icon('check', 15)}<span>${t}</span></div>`).join('')}</div></div>
        </div>
        <div class="card" style="margin-top:14px"><div class="row sp wrap"><div><b>Reset the demo</b><div class="small muted">Clears everything saved in this browser and starts again from the sample account.</div></div><button class="btn danger" data-act="pfReset">Reset demo data</button></div></div></div>`;
    },
  };
  V.actions.pfTheme = (d) => { V.state.theme = d.k; S.save(); V.shell.render(); V.app.refresh(); };
  V.actions.pfLang = (d, el) => { V.state.lang = el.value; S.save(); V.toast(el.value === 'English' ? 'Language set to English' : `<b>${el.value}</b><br>Translations are not included in this prototype; the setting is saved.`, 'info'); };
  V.actions.pfNotif = (d) => { V.state.notifPrefs[d.k] = !V.state.notifPrefs[d.k]; S.save(); V.app.refresh(); };
  V.actions.pfPersona = () => V.onboard();
  V.actions.pfReset = () => { S.reset(); V.shell.render(); location.hash = '#/home'; V.app.refresh(); V.onboard(); };

  // ================= Why Vega =================
  const COLS = ['Vega', 'Zerodha', 'Groww', 'Upstox', 'Angel One', 'Dhan', 'Robinhood', 'IBKR'];
  const CMP = [
    ['Built around the investor'],
    ['One app that adapts: Lite and Pro modes, set by persona', 'Others split this across separate apps or terminals', 'y', 'p', 'p', 'y', 'n', 'p', 'p', 'p'],
    ['All-in charges and break-even move on every order ticket', 'Brokerage, taxes, DP, GST and MTF interest before you confirm', 'y', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
    ['Portfolio health score with stress test', 'Concentration, sector balance, quality, beta', 'y', 'n', 'n', 'n', 'n', 'n', 'n', 'y'],
    ['Tax planner: ₹1.25L LTCG limit and loss harvesting', 'Actionable, inside the portfolio', 'y', 'p', 'n', 'n', 'n', 'n', 'p', 'p'],
    ['Family view and goal planning', '', 'y', 'p', 'n', 'n', 'n', 'n', 'n', 'p'],
    ['Protection from yourself'],
    ['MTF with a borrowing cap, margin-call price and P&L after interest', 'All offer MTF; the cap, daily rupee interest and one-tap delivery are the difference', 'y', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
    ['F&O unlocked by a comprehension check, not a tick-box', 'With the latest SEBI loss data', 'y', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
    ['User-set hard limits: daily loss, order count, kill switch', 'Loosening takes 12–24 hours', 'y', 'p', 'n', 'n', 'n', 'p', 'n', 'p'],
    ['Automatic trading journal with behaviour insights', 'Disposition effect, overtrading, cost drag', 'y', 'p', 'n', 'n', 'n', 'n', 'n', 'n'],
    ['Paper trading built into the same app', '', 'y', 'n', 'n', 'n', 'n', 'n', 'n', 'y'],
    ['Calm notifications; no gamified engagement', 'Price pushes opt-in; no points or streaks', 'y', 'p', 'n', 'n', 'n', 'n', 'p', 'p'],
    ['Trading power'],
    ['Options strategy builder with payoff, chance of profit and Greeks', 'Often a paid add-on elsewhere', 'y', 'p', 'p', 'p', 'p', 'y', 'p', 'y'],
    ['Hedge-aware margin shown before a multi-leg order', '', 'y', 'y', 'p', 'p', 'p', 'y', 'n', 'y'],
    ['GTT / OCO stop-loss + target', '', 'y', 'y', 'y', 'y', 'y', 'y', 'p', 'y'],
    ['Trade from chart, depth, hotkeys, command palette', '', 'y', 'p', 'p', 'p', 'p', 'y', 'p', 'y'],
    ['No-code backtester', '', 'y', 'p', 'n', 'n', 'p', 'p', 'n', 'p'],
    ['Research and AI'],
    ['Plain-English screener that shows how it read your query', '', 'y', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
    ['AI assistant: grounded, cited, no tips, confirm-before-order', '', 'y', 'n', 'n', 'n', 'p', 'n', 'p', 'p'],
    ['Everything in one account'],
    ['Stocks, direct funds, baskets, IPO, bonds, US stocks', '', 'y', 'p', 'p', 'p', 'p', 'p', 'p', 'y'],
    ['Delivery brokerage', '', '₹0', '₹0', '0.1% / ₹20', '₹20', '0.1% / ₹20', '₹0', '$0', 'from $0'],
    ['Intraday / F&O per order', '', '₹15', '₹20', '₹20', '₹20', '₹20', '₹20', '$0', 'per share'],
  ];
  const cell = (v) => (v === 'y' ? '<span class="y">●</span>' : v === 'p' ? '<span class="p">◐</span>' : v === 'n' ? '<span class="n">○</span>' : `<b>${v}</b>`);
  V.views.why = {
    render() {
      const usp = [['shield', 'It is on your side', 'Guardrails you set while calm and cannot argue with mid-trade. An F&O gate that tests understanding. A journal that shows your own habits. Designed from SEBI, FCA and OSC evidence on what harms retail traders.'], ['wallet', 'Nothing hidden', 'Every ticket shows all-in charges, the move needed to break even, margin, and for MTF the interest per day. No ancillary fees.'], ['users', 'One app for every stage', 'A first-time investor and an options scalper use the same account. Lite and Pro change the depth, not the product.'], ['layers', 'The add-ons are built in', 'Strategy builder, backtester, screener, journal, tax planner and paper trading — tools that elsewhere need separate subscriptions.'], ['spark', 'AI that explains, never tips', 'Answers come from your data with sources. It prepares orders; only you place them.'], ['clock', 'Built for the bad day', 'Public status page, post-mortems and an exit-only fallback, because outages hit hardest when markets move.']];
      return `<div class="page"><div class="page-h"><div><h1>Why Vega</h1><p>What is different, and how it compares</p></div></div>
        <div class="grid">${usp.map(([ic, t, s]) => `<div class="tile" style="cursor:default"><span class="ti">${V.icon(ic)}</span><b>${t}</b><small>${s}</small></div>`).join('')}</div>
        <div class="card" style="margin-top:14px;padding:0;overflow:hidden"><div style="overflow:auto;max-height:70vh"><table class="cmp"><thead><tr><th>Feature</th>${COLS.map((c, i) => `<th class="${i ? '' : 'v'}">${c}</th>`).join('')}</tr></thead><tbody>${CMP.map((r) => (r.length === 1 ? `<tr class="grp"><td colspan="${COLS.length + 1}">${r[0]}</td></tr>` : `<tr><td><b>${r[0]}</b>${r[1] ? `<small>${r[1]}</small>` : ''}</td>${r.slice(2).map((v, i) => `<td class="${i ? '' : 'v'}">${cell(v)}</td>`).join('')}</tr>`)).join('')}</tbody></table></div></div>
        <div class="row wrap small muted" style="margin-top:10px;gap:16px"><span><span class="up">●</span> Built in</span><span><span class="warnc">◐</span> Partial, separate app or paid add-on</span><span>○ Not found in public material</span></div>
        <div style="margin-top:10px">${ui.banner('info', 'Competitor entries reflect public product and pricing pages and reviews as read in December 2026. Some cells rest on secondary sources and could not be verified first-hand; products change often. Vega entries describe this prototype, and its pricing is a proposal. See <b>docs/FEATURES_AND_COMPARISON.md</b> for sources and the full write-up.')}</div></div>`;
    },
  };
})();
