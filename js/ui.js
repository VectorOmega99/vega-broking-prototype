/* Vega prototype — UI primitives, app shell, command palette, notifications, onboarding */
(function () {
  const F = V.fmt, $ = (s, r) => (r || document).querySelector(s);

  // ---------- toasts & modal ----------
  V.toast = (html, kind = 'info') => { const t = document.createElement('div'); t.className = 'toast ' + kind; t.innerHTML = html; $('#toasts').appendChild(t); setTimeout(() => t.remove(), 4200); };
  V.modal = {
    onClose: null,
    open(html, cls = '', onClose) { const o = $('#overlay'); o.innerHTML = `<div class="modal ${cls}" role="dialog" aria-modal="true">${html}</div>`; o.hidden = false; this.onClose = onClose || null; const f = o.querySelector('[autofocus]'); if (f) f.focus(); },
    close() { const o = $('#overlay'); if (o.hidden) return; o.hidden = true; o.innerHTML = ''; const f = this.onClose; this.onClose = null; if (f) f(); },
    isOpen: () => !$('#overlay').hidden,
    el: () => $('#overlay .modal'),
  };
  V.actions.closeModal = () => V.modal.close();

  // ---------- quote text ----------
  V.qtxt = (q, f) => (f === 'chg' ? `${q.chg >= 0 ? '+' : ''}${F.num(q.chg)} (${F.pct(q.chgp)})` : f === 'chgp' ? F.pct(q.chgp) : F.num(q.ltp));
  const ui = (V.ui = {});
  ui.q = (id, f = 'ltp', cls = '') => { const q = V.mkt.q(id); return `<span class="q ${cls} ${f !== 'ltp' || cls.includes('col') ? F.cls(q.chg) : ''}" data-q="${id}" data-f="${f}">${V.qtxt(q, f)}</span>`; };
  ui.tabs = (items, on, act) => `<div class="tabs" role="tablist">${items.map(([k, l]) => `<button role="tab" class="${k === on ? 'on' : ''}" data-act="${act}" data-k="${k}">${l}</button>`).join('')}</div>`;
  ui.seg = (items, on, act, cls = '') => `<div class="seg ${cls}">${items.map(([k, l]) => `<button class="${String(k) === String(on) ? 'on' : ''}" data-act="${act}" data-k="${k}">${l}</button>`).join('')}</div>`;
  ui.chips = (items, on, act) => `<div class="chips">${items.map(([k, l]) => `<button class="chip ${k === on ? 'on' : ''}" data-act="${act}" data-k="${k}">${l}</button>`).join('')}</div>`;
  ui.kpi = (label, val, sub = '', cls = '') => `<div class="kpi ${cls}"><small>${label}</small><b>${val}</b>${sub ? `<div><span>${sub}</span></div>` : ''}</div>`;
  ui.empty = (t, s = '', btn = '') => `<div class="empty"><b>${t}</b>${s}${btn ? `<div style="margin-top:12px">${btn}</div>` : ''}</div>`;
  ui.pl = (n, d = 2) => `<span class="${F.cls(n)}">${F.sinr(n, d)}</span>`;
  ui.pc = (n, d = 2) => `<span class="${F.cls(n)}">${F.pct(n, d)}</span>`;
  ui.sw = (on, act, extra = '') => `<button class="switch ${on ? 'on' : ''}" role="switch" aria-checked="${!!on}" data-act="${act}" ${/aria-label/.test(extra) ? '' : `aria-label="${V.esc(act.replace(/([A-Z])/g, ' $1').toLowerCase())}"`} ${extra}></button>`;
  ui.banner = (kind, html, icon = 'info') => `<div class="banner ${kind}">${V.icon(icon, 16)}<div>${html}</div></div>`;
  ui.symRow = (s, right) => { const x = V.SMAP[s]; return `<div class="li click" data-act="go" data-to="stock/${s}"><div class="avatar">${s.slice(0, 2)}</div><div class="t"><b>${s}</b><small>${V.esc(x.n)}</small></div><div class="r">${right || `<b>${ui.q(s)}</b><br><small>${ui.q(s, 'chgp')}</small>`}</div></div>`; };
  ui.back = (to, label) => `<button class="btn sm ghost" data-act="go" data-to="${to}">${V.icon('back', 15)} ${label}</button>`;

  // ---------- shell ----------
  const NAV = [['home', 'Home', 'home'], ['watchlist', 'Watchlist', 'list', 'only-m'], ['portfolio', 'Portfolio', 'pie'], ['pnl', 'Profit & loss', 'target'], ['orders', 'Orders', 'orders'], ['margin', 'Margin & square-off', 'shield'], ['fno', 'F&O', 'bolt'], ['commodity', 'Commodities', 'globe'], ['mtf', 'MTF', 'layers'], ['invest', 'Invest', 'sprout'], ['invest/ipo', 'IPO', 'trend'], ['screener', 'Screener', 'filter'], ['tools', 'Tools', 'tools'], ['copilot', 'Copilot', 'spark'], ['learn', 'Learn', 'book'], ['support', 'Help', 'info'], ['why', 'Why Vega', 'trophy']];
  V.shell = {
    render() { this.side(); this.top(); this.rail(); this.bottom(); document.documentElement.dataset.theme = V.state.theme; },
    side() {
      const cur = V.app ? V.app.cur.name : 'home', st = V.state;
      $('#side').innerHTML = `<div class="brand"><i>V</i>Vega<small>PROTO</small></div>` +
        NAV.filter((n) => n[3] !== 'only-m').map(([k, l, ic]) => `<button class="nav ${cur === k || (k === 'invest/ipo' && cur === 'invest' && V.app.cur.p[0] === 'ipo') ? 'on' : ''}" data-act="go" data-to="${k}">${V.icon(ic)}${l}${k === 'fno' && !st.fnoOk ? '<span class="tag">locked</span>' : ''}${k === 'copilot' ? '<span class="tag">AI</span>' : ''}</button>`).join('') +
        `<div class="side-sp"></div><button class="nav ${cur === 'funds' ? 'on' : ''}" data-act="go" data-to="funds">${V.icon('wallet')}Funds</button><button class="nav ${cur === 'profile' ? 'on' : ''}" data-act="go" data-to="profile">${V.icon('user')}Account</button>` +
        `<div class="side-note">Prototype. Prices, funds and news are simulated. No real orders are placed.</div>`;
    },
    top() {
      const st = V.state, unread = st.notifs.filter((n) => !n.read).length;
      $('#top').innerHTML = `<div class="brand only-m" style="padding:0"><i>V</i></div>
        <button class="search" data-act="palette" aria-label="Search">${V.icon('search', 16)}<span>Search or type a command…</span><kbd>⌘K</kbd></button>
        <div class="ticker">${['NIFTY', 'SENSEX', 'BANKNIFTY', 'VIX'].map((s) => `<div data-act="go" data-to="stock/${s}"><b>${V.SMAP[s].n}</b>${ui.q(s)}${ui.q(s, 'chgp')}</div>`).join('')}</div>
        <div class="top-r">
          <span class="hide-m">${ui.seg([['lite', 'Lite'], ['pro', 'Pro']], st.mode, 'setMode')}</span>
          <button class="pill ${st.paper ? 'paper' : ''} hide-m" data-act="togglePaper" title="Paper trading uses virtual money">${V.icon('flask', 14)}${st.paper ? 'Paper ON' : 'Paper'}</button>
          <button class="pill hide-m" data-act="go" data-to="funds">${V.icon('wallet', 14)}<span id="top-funds">${F.compact(V.store.avail())}</span></button>
          <button class="pill ${st.guide === false ? '' : 'guide-on'}" data-act="guideToggle" title="Explains each screen: what it does, why it matters, how it compares">${V.icon('info', 14)}<span class="hide-m">Guide ${st.guide === false ? 'off' : 'on'}</span></button>
          <button class="iconbtn" data-act="notifs" aria-label="Notifications">${V.icon('bell')}${unread ? `<span class="dot">${unread}</span>` : ''}</button>
          <button class="iconbtn" data-act="toggleTheme" aria-label="Toggle theme">${V.icon(st.theme === 'dark' ? 'sun' : 'moon')}</button>
        </div>`;
    },
    rail() { $('#rail').innerHTML = this.watchHtml(); },
    watchHtml() {
      const st = V.state, wl = st.watch[st.wl] || st.watch[0];
      return `<div class="rail-h"><div class="row sp" style="margin-bottom:8px"><h3>Watchlist</h3><button class="btn xs" data-act="palette" data-mode="add">${V.icon('plus', 13)} Add</button></div>
        <div class="tabs" style="margin-bottom:0">${st.watch.map((w, i) => `<button class="${i === st.wl ? 'on' : ''}" data-act="wlTab" data-i="${i}">${V.esc(w.name)}</button>`).join('')}</div></div>
        <div>${wl.items.map((s) => { const x = V.SMAP[s]; if (!x) return ''; return `<div class="wl-row" data-act="go" data-to="stock/${s}"><div><b>${s}</b><small>${V.esc(x.n)}</small></div><div>${V.spark(V.mkt.candles(s, '1D').map((c) => c.c), 62, 24)}</div><div class="r"><b>${ui.q(s)}</b><small>${ui.q(s, 'chgp')}</small></div><div class="wl-act">${x.idx ? '' : `<button class="bb" data-act="buy" data-id="${s}" title="Buy">B</button><button class="ss" data-act="sell" data-id="${s}" title="Sell">S</button>`}<button class="xx" data-act="wlRemove" data-id="${s}" title="Remove">${V.icon('x', 13)}</button></div></div>`; }).join('') || ui.empty('Empty list', 'Add stocks with the Add button.')}</div>`;
    },
    bottom() {
      const cur = V.app ? V.app.cur.name : 'home';
      $('#bottom').innerHTML = [['home', 'Home', 'home'], ['watchlist', 'Watchlist', 'list'], ['portfolio', 'Portfolio', 'pie'], ['orders', 'Orders', 'orders']].map(([k, l, ic]) => `<button class="${cur === k ? 'on' : ''}" data-act="go" data-to="${k}">${V.icon(ic, 20)}${l}</button>`).join('') + `<button data-act="moreMenu">${V.icon('more', 20)}More</button>`;
    },
  };

  V.views.watchlist = { render: () => `<div class="page" style="padding-left:0;padding-right:0"><h1 class="sr-only">Watchlist</h1>${V.shell.watchHtml()}</div>` };

  V.actions.go = (d) => { V.modal.close(); location.hash = '#/' + d.to; };
  V.actions.buy = (d) => V.orderpad.open({ id: d.id, side: 'BUY' });
  V.actions.sell = (d) => V.orderpad.open({ id: d.id, side: 'SELL' });
  V.actions.setMode = (d) => { V.state.mode = d.k; V.store.save(); V.shell.render(); V.app.refresh(); V.toast(d.k === 'pro' ? '<b>Pro mode</b><br>Depth, advanced orders, Greeks and hotkeys enabled.' : '<b>Lite mode</b><br>Simpler screens and plain-language labels.'); };
  V.actions.togglePaper = () => { V.state.paper = !V.state.paper; V.store.save(); V.shell.render(); V.app.refresh(); V.app.demoBar(); V.toast(V.state.paper ? '<b>Paper trading ON</b><br>You are trading ₹10,00,000 of virtual money at live simulated prices.' : '<b>Paper trading OFF</b><br>Back to your main (demo) account.', 'info'); };
  V.actions.toggleTheme = () => { V.state.theme = V.state.theme === 'dark' ? 'light' : 'dark'; V.store.save(); V.shell.render(); V.app.refresh(); };
  V.actions.wlTab = (d) => { V.state.wl = +d.i; V.store.save(); V.shell.rail(); if (V.app.cur.name === 'watchlist') V.app.refresh(); };
  V.actions.wlRemove = (d) => { const wl = V.state.watch[V.state.wl]; wl.items = wl.items.filter((s) => s !== d.id); V.store.save(); V.shell.rail(); if (V.app.cur.name === 'watchlist') V.app.refresh(); };
  V.actions.wlToggle = (d) => { const wl = V.state.watch[V.state.wl]; if (wl.items.includes(d.id)) { wl.items = wl.items.filter((s) => s !== d.id); V.toast(`${d.id} removed from ${V.esc(wl.name)}`); } else { wl.items.push(d.id); V.toast(`${d.id} added to ${V.esc(wl.name)}`, 'ok'); } V.store.save(); V.shell.rail(); V.app.refresh(); };
  V.actions.moreMenu = () => V.modal.open(`<div class="modal-h"><h2>More</h2><button class="iconbtn" data-act="closeModal">${V.icon('x')}</button></div><div class="moreg">${[['pnl', 'Profit & loss', 'target'], ['margin', 'Margin & square-off', 'shield'], ['fno', 'F&O', 'bolt'], ['commodity', 'Commodities', 'globe'], ['mtf', 'MTF', 'layers'], ['invest', 'Invest', 'sprout'], ['invest/ipo', 'IPO', 'trend'], ['screener', 'Screener', 'filter'], ['tools', 'Tools', 'tools'], ['copilot', 'Copilot', 'spark'], ['learn', 'Learn', 'book'], ['funds', 'Funds', 'wallet'], ['support', 'Help', 'info'], ['profile', 'Account', 'user'], ['why', 'Why Vega', 'trophy']].map(([k, l, ic]) => `<button class="tile" data-act="go" data-to="${k}"><span class="ti">${V.icon(ic)}</span><b>${l}</b></button>`).join('')}</div>${V.pwa.btn('btn block primary') ? `<div style="margin-top:12px">${V.pwa.btn('btn block primary')}</div>` : ''}<div class="hr"></div><div class="row sp"><span>Mode</span>${ui.seg([['lite', 'Lite'], ['pro', 'Pro']], V.state.mode, 'setMode')}</div><div class="row sp" style="margin-top:10px"><span>Paper trading</span>${ui.sw(V.state.paper, 'togglePaper')}</div>`);

  // ---------- notifications ----------
  V.actions.notifs = () => {
    const ns = V.state.notifs;
    V.modal.open(`<div class="modal-h"><h2>Notifications</h2><button class="iconbtn" data-act="closeModal">${V.icon('x')}</button></div>
      ${ui.banner('info', 'Vega only notifies you about your orders, your risk and your portfolio. Price-move pushes and promotions are off unless you opt in — research by the UK FCA found trading-app push alerts increase risky trading.', 'shield')}
      <div style="margin-top:10px">${ns.map((n) => `<div class="li"><span class="badge ${n.kind === 'ok' ? 'ok' : n.kind === 'warn' ? 'warn' : 'info'}">${n.kind === 'ok' ? 'Order' : n.kind === 'warn' ? 'Risk' : 'Info'}</span><div class="t"><b>${V.esc(n.title)}</b><small style="white-space:normal">${V.esc(n.body)}</small></div><small class="muted">${F.time(n.ts)}</small></div>`).join('') || ui.empty('All caught up')}</div>`);
    ns.forEach((n) => (n.read = true)); V.store.save(); V.shell.top();
  };

  // ---------- command palette ----------
  let pal = { items: [], i: 0, mode: '' };
  const PAGES = [['home', 'Home'], ['portfolio', 'Portfolio'], ['orders', 'Orders'], ['fno', 'F&O — option chain, futures & strategy builder'], ['commodity', 'Commodities — gold, silver, crude, metals (MCX)'], ['invest', 'Invest — funds, baskets, IPO, bonds'], ['screener', 'Screener'], ['tools', 'Tools'], ['tools/backtest', 'Strategy backtester'], ['tools/journal', 'Trading journal'], ['tools/risk', 'Risk guardrails & kill switch'], ['tools/alerts', 'Alerts'], ['tools/calc', 'Calculators'], ['tools/goals', 'Goals'], ['copilot', 'Copilot'], ['learn', 'Learn'], ['funds', 'Funds'], ['profile', 'Account'], ['why', 'Why Vega — comparison']];
  function palSearch(qs) {
    const q = qs.trim().toLowerCase(), out = [];
    const m = q.match(/^(buy|sell)\s+(?:(\d+)\s+)?([a-z&]+)(?:\s+(\d+))?/);
    if (m) { const s = V.STOCKS.find((x) => x.s.toLowerCase().startsWith(m[3]) || x.n.toLowerCase().startsWith(m[3])); if (s) out.push({ ic: 'bolt', t: `${m[1] === 'buy' ? 'Buy' : 'Sell'} ${m[2] || m[4] || 1} × ${s.s}`, sub: 'Open order ticket', run: () => V.orderpad.open({ id: s.s, side: m[1].toUpperCase(), qty: +(m[2] || m[4] || 1) }) }); }
    V.STOCKS.concat(V.INDICES).forEach((x) => { if (!q || x.s.toLowerCase().includes(q) || x.n.toLowerCase().includes(q)) out.push({ ic: 'trend', t: x.s, sub: x.n, run: () => { if (pal.mode === 'add') { V.actions.wlToggle({ id: x.s }); } else location.hash = '#/stock/' + x.s; } }); });
    if (pal.mode !== 'add') {
      PAGES.forEach(([k, l]) => { if (q && l.toLowerCase().includes(q)) out.push({ ic: 'chev', t: l, sub: 'Go to', run: () => (location.hash = '#/' + k) }); });
      if (q.length > 2) out.push({ ic: 'spark', t: `Ask Copilot: “${V.esc(qs.trim())}”`, sub: 'AI', run: () => { V.copilotAsk = qs.trim(); location.hash = '#/copilot'; } });
      if ('paper'.includes(q) && q) out.push({ ic: 'flask', t: 'Toggle paper trading', sub: 'Command', run: () => V.actions.togglePaper() });
      if ('kill switch'.includes(q) && q) out.push({ ic: 'shield', t: 'Open kill switch', sub: 'Command', run: () => (location.hash = '#/tools/risk') });
    }
    return out.slice(0, 12);
  }
  function palDraw() { const l = $('#pal-list'); if (!l) return; l.innerHTML = pal.items.map((it, i) => `<div class="pal-it ${i === pal.i ? 'on' : ''}" data-act="palRun" data-i="${i}">${V.icon(it.ic, 16)}<b>${it.t}</b><small>${V.esc(it.sub)}</small></div>`).join('') || '<div class="empty">No matches</div>'; }
  V.actions.palette = (d) => { pal.mode = (d && d.mode) || ''; pal.i = 0; pal.items = palSearch(''); V.modal.open(`<input class="pal-in" id="pal-in" autofocus placeholder="${pal.mode === 'add' ? 'Add a stock to your watchlist…' : 'Search stocks, pages — or type “buy 10 infy”'}" data-inp="palInput" autocomplete="off"><div class="pal-list" id="pal-list"></div><div class="pal-ft">↑↓ to move · Enter to select · Esc to close</div>`, 'palette'); palDraw(); };
  V.actions.palInput = (d, el) => { pal.items = palSearch(el.value); pal.i = 0; palDraw(); };
  V.actions.palRun = (d) => { const it = pal.items[+d.i]; if (!it) return; if (pal.mode !== 'add') V.modal.close(); it.run(); };
  V.palKey = (e) => { if (!$('#pal-in')) return false; if (e.key === 'ArrowDown') { pal.i = Math.min(pal.items.length - 1, pal.i + 1); palDraw(); e.preventDefault(); return true; } if (e.key === 'ArrowUp') { pal.i = Math.max(0, pal.i - 1); palDraw(); e.preventDefault(); return true; } if (e.key === 'Enter') { V.actions.palRun({ i: pal.i }); e.preventDefault(); return true; } return false; };

  // ---------- onboarding (persona) ----------
  V.onboard = () => V.modal.open(`<div class="stack"><div><div class="brand" style="padding:0 0 6px"><i>V</i>Vega</div><h1>One app that fits how you invest</h1><p class="muted" style="margin-top:4px">Pick what sounds like you. It sets up your home screen and how much detail you see — you can switch any time.</p></div>
    <div class="persona">
      <button data-act="persona" data-k="beginner"><b>${V.icon('sprout')} I'm just starting</b><small>Plain-language screens, a guided first SIP, lessons in context, practice with virtual money.</small></button>
      <button data-act="persona" data-k="investor"><b>${V.icon('pie')} Long-term investor</b><small>Portfolio health, goals, funds and baskets, tax planning. No noise.</small></button>
      <button data-act="persona" data-k="trader"><b>${V.icon('trend')} Active trader</b><small>Pro charts, depth, advanced orders, hotkeys, journal and guardrails.</small></button>
      <button data-act="persona" data-k="fno"><b>${V.icon('bolt')} F&O trader</b><small>Option chain with Greeks, strategy builder with payoff, margin and probability.</small></button>
    </div>
    <p class="small muted">This is a prototype with simulated market data and a demo account. Nothing here is investment advice.</p></div>`, 'wide', () => { if (!V.state.onboarded) { V.state.onboarded = true; V.store.save(); } });
  V.actions.persona = (d) => { const st = V.state; st.persona = d.k; st.onboarded = true; st.mode = d.k === 'trader' || d.k === 'fno' ? 'pro' : 'lite'; V.store.save(); V.modal.close(); V.shell.render(); if (d.k === 'fno') location.hash = '#/fno'; else if (location.hash !== '#/home') location.hash = '#/home'; else V.app.refresh(); };
})();
