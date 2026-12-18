/* Vega prototype — Stock page: chart with trade-from-chart, depth, scorecard, financials, technicals, news */
(function () {
  const F = V.fmt, ui = V.ui, S = V.store;
  const st = { tf: '1D', type: 'candle', ind: { sma: false, ema: false, bb: false, vwap: false, rsi: false }, tab: 'overview' };
  let chart = null, sym = null;

  function lines() {
    const out = [], b = S.book(), h = b.holdings.find((x) => x.s === sym);
    if (h) out.push({ p: h.avg, t: `Avg ${F.num(h.avg)} × ${h.qty}`, c: '#5b8cff' });
    b.positions.filter((p) => p.id === sym && p.qty).forEach((p) => out.push({ p: p.avg, t: `${p.product} ${p.qty > 0 ? '+' : ''}${p.qty}`, c: '#b072ff' }));
    b.orders.filter((o) => o.id === sym && o.status === 'OPEN').forEach((o) => out.push({ p: o.price || o.trigger, t: `${o.side} ${o.qty} ${o.type}`, c: o.side === 'BUY' ? '#2f7df6' : '#f0506e' }));
    b.gtts.filter((g) => g.id === sym && g.status === 'ACTIVE').forEach((g) => { out.push({ p: g.trig, t: g.kind === 'oco' ? 'Stop-loss' : 'GTT', c: '#f0506e' }); if (g.kind === 'oco') out.push({ p: g.trig2, t: 'Target', c: '#19c37d' }); });
    V.state.alerts.filter((a) => a.id === sym && a.on).forEach((a) => out.push({ p: a.val, t: 'Alert', c: '#f5a524' }));
    return out;
  }

  function scores(x) {
    const peers = V.STOCKS.filter((s) => s.sec === x.sec).map((s) => s.pe).sort((a, b) => a - b), med = peers[Math.floor(peers.length / 2)];
    const r6 = V.mkt.ret(sym, 132), rsi = V.mkt.rsi(V.mkt.closes(sym, 60)).pop();
    const quality = V.clamp((x.roe / 28) * 8 + (x.de < 0.5 ? 2 : x.de < 1.2 ? 1 : 0), 1, 10);
    const value = V.clamp(10 - (x.pe / med) * 4.5 - x.pe / 40 + x.dy * 0.4, 1, 10);
    const mom = V.clamp(5 + r6 / 6 + (rsi - 50) / 20, 1, 10);
    const stab = V.clamp(10 - (x.beta - 0.6) * 7, 1, 10);
    const say = (v, a, b, c) => (v >= 7 ? a : v >= 4.5 ? b : c);
    return [['Quality', quality, say(quality, 'Strong returns on capital, manageable debt', 'Average profitability', 'Weak returns or high debt')], ['Valuation', value, say(value, 'Cheaper than sector peers', 'Fairly priced vs peers', `Expensive — PE ${x.pe} vs sector ${med}`)], ['Momentum', mom, say(mom, 'Price trend is strong', 'Sideways trend', 'Price trend is weak')], ['Stability', stab, say(stab, 'Moves less than the market', 'Moves with the market', 'More volatile than the market')]];
  }
  function tech() {
    const c = V.mkt.closes(sym, 260), l = c[c.length - 1], last = (a) => a[a.length - 1];
    const rsi = last(V.mkt.rsi(c)), s20 = last(V.mkt.sma(c, 20)), s50 = last(V.mkt.sma(c, 50)), s200 = last(V.mkt.sma(c, 200));
    const e12 = V.mkt.ema(c, 12), e26 = V.mkt.ema(c, 26), macd = c.map((_, i) => (e26[i] == null ? 0 : e12[i] - e26[i])), sig = last(V.mkt.ema(macd.slice(26), 9)), m = last(macd);
    const d = V.mkt.daily(sym).slice(-1)[0], pv = (d.h + d.l + d.c) / 3;
    const sigs = [['RSI (14)', rsi.toFixed(1), rsi > 70 ? -1 : rsi < 30 ? 1 : rsi > 55 ? 1 : rsi < 45 ? -1 : 0, rsi > 70 ? 'Overbought' : rsi < 30 ? 'Oversold' : 'Neutral zone'], ['MACD', m.toFixed(2), m > sig ? 1 : -1, m > sig ? 'Above signal line' : 'Below signal line'], ['20-day average', F.num(s20), l > s20 ? 1 : -1, l > s20 ? 'Price above' : 'Price below'], ['50-day average', F.num(s50), l > s50 ? 1 : -1, l > s50 ? 'Price above' : 'Price below'], ['200-day average', F.num(s200), l > s200 ? 1 : -1, l > s200 ? 'Long-term uptrend' : 'Long-term downtrend']];
    const net = V.sum(sigs, (s) => s[2]);
    return { sigs, net, piv: { r2: pv + (d.h - d.l), r1: 2 * pv - d.l, p: pv, s1: 2 * pv - d.h, s2: pv - (d.h - d.l) } };
  }
  function depthHtml() {
    const lv = V.state.mode === 'pro' ? 10 : 5, d = V.mkt.depth(sym, lv), mx = Math.max(...d.bids.concat(d.asks).map((x) => x.q));
    const col = (arr, cls) => arr.map((x) => `<div class="lv ${cls}"><i style="width:${(x.q / mx) * 100}%"></i><span class="${cls === 'bid' ? 'up' : 'down'}">${F.num(x.p)}</span><span>${F.qty(x.q)}</span></div>`).join('');
    const bp = (d.tb / (d.tb + d.ta)) * 100;
    return `<div class="depth"><div><div class="row sp small muted" style="padding:0 6px 4px"><span>Bid</span><span>Qty</span></div>${col(d.bids, 'bid')}</div><div><div class="row sp small muted" style="padding:0 6px 4px"><span>Ask</span><span>Qty</span></div>${col(d.asks, 'ask')}</div></div>
      <div class="row small" style="margin-top:8px;gap:6px"><span class="up">${F.qty(d.tb)}</span><div class="prog grow" style="background:var(--down)"><i style="width:${bp}%;background:var(--up);border-radius:9px 0 0 9px"></i></div><span class="down">${F.qty(d.ta)}</span></div>`;
  }
  function myPos() {
    const b = S.book(), h = b.holdings.find((x) => x.s === sym), q = V.mkt.q(sym); if (!h) return '';
    const pl = (q.ltp - h.avg) * h.qty;
    return `<div class="card flat" id="st-my"><div class="row sp wrap"><div class="row wrap" style="gap:20px"><div class="kpi"><small>You hold</small><b>${h.qty} shares</b></div><div class="kpi"><small>Avg price</small><b>${F.inr(h.avg)}</b></div><div class="kpi"><small>Current value</small><b>${F.inr(h.qty * q.ltp, 0)}</b></div><div class="kpi"><small>Return</small><b class="${F.cls(pl)}">${F.sinr(pl, 0)} (${F.pct(((q.ltp - h.avg) / h.avg) * 100)})</b></div></div><button class="btn sm" data-act="stGtt" data-id="${sym}">${V.icon('shield', 14)} Protect with stop-loss</button></div></div>`;
  }

  function overview(x, idx) {
    const q = V.mkt.q(sym), r = V.mkt.range52(sym), pos = V.clamp(((q.ltp - r.lo) / (r.hi - r.lo)) * 100, 0, 100), dpos = V.clamp(((q.ltp - q.low) / (q.high - q.low || 1)) * 100, 0, 100);
    const rg = `<div class="card"><div class="card-h"><h3>Price range</h3></div><div class="row sp small"><span class="muted">Today's low ${F.num(q.low)}</span><span class="muted">High ${F.num(q.high)}</span></div><div class="range"><i style="left:${dpos}%"></i></div><div class="row sp small" style="margin-top:12px"><span class="muted">52-week low ${F.num(r.lo)}</span><span class="muted">High ${F.num(r.hi)}</span></div><div class="range"><i style="left:${pos}%"></i></div>
      <div class="kv" style="margin-top:14px"><div><small>Open</small><b>${F.num(q.open)}</b></div><div><small>Prev close</small><b>${F.num(q.prev)}</b></div>${idx ? '' : `<div><small>Volume</small><b>${F.qty(q.vol)}</b></div>`}<div><small>1M return</small><b>${ui.pc(V.mkt.ret(sym, 22))}</b></div><div><small>1Y return</small><b>${ui.pc(V.mkt.ret(sym, 250))}</b></div><div><small>3Y return</small><b>${ui.pc(V.mkt.ret(sym, 750))}</b></div></div></div>`;
    if (idx) return `<div class="g2">${rg}<div class="card"><div class="card-h"><h3>How to invest in ${V.esc(x.n)}</h3></div><div class="stack s">${ui.banner('info', 'An index cannot be bought directly. The low-cost route is an index fund or ETF; the leveraged route is options.')}<button class="btn" data-act="go" data-to="invest">${V.icon('sprout')} Index funds & SIP</button>${x.fno ? `<button class="btn" data-act="fnoOpen" data-u="${sym}">${V.icon('bolt')} ${sym} option chain</button>` : ''}</div></div></div>`;
    const sc = scores(x);
    return `<div class="g2">
      <div class="card"><div class="card-h"><h3>Scorecard</h3><span class="small muted">Rules-based, out of 10</span></div><div class="stack">${sc.map(([n, v, t]) => `<div><div class="row sp"><b>${n}</b><span class="small muted">${t}</span></div><div class="score"><div class="prog"><i style="width:${v * 10}%;background:${v >= 7 ? 'var(--up)' : v >= 4.5 ? 'var(--warn)' : 'var(--down)'}"></i></div><b>${v.toFixed(1)}</b></div></div>`).join('')}</div><div class="small muted" style="margin-top:10px">A summary of facts, not a recommendation to buy or sell.</div></div>
      <div class="card"><div class="card-h"><h3>Market depth</h3><span class="badge">${V.state.mode === 'pro' ? '10 levels' : '5 levels'}</span></div><div id="st-depth">${depthHtml()}</div></div>
      ${rg}
      <div class="card"><div class="card-h"><h3>Key numbers</h3></div><div class="kv"><div><small>Market cap</small><b>${F.cr(x.mcap)}</b></div><div><small>P/E</small><b>${x.pe}</b></div><div><small>P/B</small><b>${x.pb}</b></div><div><small>ROE</small><b>${x.roe}%</b></div><div><small>Debt / equity</small><b>${x.de}</b></div><div><small>Dividend yield</small><b>${x.dy}%</b></div><div><small>EPS</small><b>₹${x.eps}</b></div><div><small>Beta</small><b>${x.beta}</b></div></div><div class="hr"></div><p class="small muted">${V.esc(x.about)}</p></div>
    </div>`;
  }
  function financials(x) {
    const peers = V.STOCKS.filter((s) => s.sec === x.sec).slice(0, 6);
    return `<div class="g2">
      <div class="card"><div class="card-h"><h3>Revenue</h3><span class="badge ok">${x.revG}% 3Y CAGR</span></div>${V.bars(x.fin.map((f) => ({ l: f.y, v: f.rev, txt: F.qty(f.rev) })), 150)}</div>
      <div class="card"><div class="card-h"><h3>Net profit</h3><span class="badge ok">${x.patG}% 3Y CAGR</span></div>${V.bars(x.fin.map((f) => ({ l: f.y, v: f.pat, txt: F.qty(f.pat), c: 'var(--up)' })), 150)}</div>
      <div class="card"><div class="card-h"><h3>Who owns it</h3></div><div class="row">${V.donut(Object.entries(x.sh).map(([k, v]) => ({ label: k, v })), 130, x.sh.Promoters + '%')}${V.legend(Object.entries(x.sh).map(([k, v]) => ({ label: k, txt: v + '%' })))}</div></div>
      <div class="card"><div class="card-h"><h3>Compared with peers</h3></div><div class="tblwrap"><table class="tbl"><thead><tr><th>Company</th><th class="r">P/E</th><th class="r">ROE</th><th class="r">1Y</th></tr></thead><tbody>${peers.map((p) => `<tr data-act="go" data-to="stock/${p.s}" style="cursor:pointer"><td><b>${p.s}</b>${p.s === sym ? ' <span class="badge info">this</span>' : ''}</td><td class="r">${p.pe}</td><td class="r">${p.roe}%</td><td class="r">${ui.pc(V.mkt.ret(p.s, 250), 1)}</td></tr>`).join('')}</tbody></table></div></div>
    </div><div class="small muted" style="margin-top:10px">Figures in ₹ crore. Sample data for the prototype.</div>`;
  }
  function technicals() {
    const t = tech(), verdict = t.net >= 3 ? ['Bullish', 'ok'] : t.net <= -3 ? ['Bearish', 'bad'] : ['Mixed', 'warn'];
    return `<div class="g2"><div class="card"><div class="card-h"><h3>Signals</h3><span class="badge ${verdict[1]}">${verdict[0]} · ${t.sigs.filter((s) => s[2] > 0).length} of ${t.sigs.length} positive</span></div>${t.sigs.map(([n, v, s, d]) => `<div class="li"><div class="t"><b>${n}</b><small>${d}</small></div><b>${v}</b><span class="badge ${s > 0 ? 'ok' : s < 0 ? 'bad' : ''}">${s > 0 ? 'Bullish' : s < 0 ? 'Bearish' : 'Neutral'}</span></div>`).join('')}</div>
      <div class="card"><div class="card-h"><h3>Support & resistance</h3><span class="small muted">Classic pivots</span></div>${[['Resistance 2', t.piv.r2, 'down'], ['Resistance 1', t.piv.r1, 'down'], ['Pivot', t.piv.p, ''], ['Support 1', t.piv.s1, 'up'], ['Support 2', t.piv.s2, 'up']].map(([n, v, c]) => `<div class="dl"><span>${n}</span><b class="${c}">${F.num(v)}</b></div>`).join('')}<div class="hr"></div>${ui.banner('info', 'Indicators describe the past. They help with timing and risk levels, not with certainty.')}</div></div>`;
  }
  function news(x) {
    const ns = V.newsFor(sym), pos = ns.filter((n) => n.sent === 'pos').length, neg = ns.filter((n) => n.sent === 'neg').length;
    return `<div class="card"><div class="card-h"><h3>${V.icon('spark')} In short</h3><span class="badge">Sample feed</span></div><p class="small" style="line-height:1.6">${pos} of the last ${ns.length} headlines on ${V.esc(x.n)} read positive and ${neg} negative. The stock is ${ui.pc(V.mkt.ret(sym, 22), 1)} over the past month against ${ui.pc(V.mkt.ret('NIFTY', 22), 1)} for the NIFTY.</p></div>
      <div class="card" style="margin-top:14px">${ns.map((n) => `<div class="li"><span class="badge ${n.sent === 'pos' ? 'ok' : n.sent === 'neg' ? 'bad' : ''}">${n.sent === 'pos' ? 'Positive' : n.sent === 'neg' ? 'Negative' : 'Neutral'}</span><div class="t"><b style="white-space:normal">${V.esc(n.t)}</b><small>${n.src} · ${n.ago}</small></div></div>`).join('')}</div>
      <div class="small muted" style="margin-top:10px">Headlines are illustrative placeholders, not real news.</div>`;
  }

  V.views.stock = {
    render(p) {
      sym = V.SMAP[p[0]] ? p[0] : 'RELIANCE'; const x = V.SMAP[sym], idx = !!x.idx, pro = V.state.mode === 'pro';
      const inWl = V.state.watch[V.state.wl].items.includes(sym);
      const tfs = ['1D', '1W', '1M', '3M', '1Y', '5Y'];
      const inds = [['sma', 'SMA 20'], ['ema', 'EMA 50'], ['bb', 'Bollinger'], ['vwap', 'VWAP'], ['rsi', 'RSI']];
      const tabs = idx ? [['overview', 'Overview'], ['technicals', 'Technicals']] : [['overview', 'Overview'], ['financials', 'Financials'], ['technicals', 'Technicals'], ['news', 'News']];
      if (!tabs.some((t) => t[0] === st.tab)) st.tab = 'overview';
      return `<div class="page">
        <div class="page-h"><div class="avatar" style="width:44px;height:44px;font-size:14px">${sym.slice(0, 2)}</div>
          <div class="grow"><div class="row wrap" style="gap:8px"><h1>${V.esc(x.n)}</h1><span class="badge">${idx ? 'Index' : 'NSE: ' + sym}</span>${idx ? '' : `<span class="badge">${x.sec}</span>`}</div>
            <div class="row" style="gap:10px;margin-top:2px"><b style="font-size:24px">${ui.q(sym)}</b>${ui.q(sym, 'chg')}</div></div>
          <div class="row wrap">
            <button class="btn sm ${inWl ? 'primary' : ''}" data-act="wlToggle" data-id="${sym}" title="Watchlist">${V.icon('star', 15)}</button>
            <button class="btn sm" data-act="stAlert" data-id="${sym}">${V.icon('bell', 15)} Alert</button>
            ${idx ? '' : `<button class="btn sm" data-act="stGtt" data-id="${sym}">${V.icon('clock', 15)} GTT</button>`}
            ${x.fno ? `<button class="btn sm" data-act="fnoOpen" data-u="${sym}">${V.icon('bolt', 15)} Options</button>` : ''}
            ${idx ? '' : `<button class="btn buy" data-act="buy" data-id="${sym}">Buy${pro ? ' <small>B</small>' : ''}</button><button class="btn sell" data-act="sell" data-id="${sym}">Sell${pro ? ' <small>S</small>' : ''}</button>`}
          </div></div>
        ${myPos()}
        <div class="card" style="margin-top:14px;padding:12px">
          <div class="row sp wrap" style="margin-bottom:8px">${ui.seg(tfs.map((t) => [t, t]), st.tf, 'stTf')}
            <div class="row wrap">${ui.seg([['candle', 'Candles'], ['line', 'Line']], st.type, 'stType')}<div class="chips">${inds.map(([k, l]) => `<button class="chip ${st.ind[k] ? 'on' : ''}" data-act="stInd" data-k="${k}">${l}</button>`).join('')}</div></div></div>
          <div class="chart-wrap" id="st-wrap"><canvas id="st-chart"></canvas></div>
          <div class="small muted" style="margin-top:6px">${idx ? 'Simulated data.' : 'Click anywhere on the chart to place a limit order, GTT or alert at that price. Dashed lines show your average price, open orders and alerts.'}</div>
        </div>
        <div style="margin-top:14px">${ui.tabs(tabs, st.tab, 'stTab')}${st.tab === 'overview' ? overview(x, idx) : st.tab === 'financials' ? financials(x) : st.tab === 'technicals' ? technicals() : news(x)}</div>
      </div>`;
    },
    mount() {
      const c = document.getElementById('st-chart'), idx = V.SMAP[sym].idx;
      chart = new V.Chart(c, { type: st.type, ...st.ind, vol: !idx, intraday: st.tf === '1D', lines: lines(), onPick: idx ? null : (price, e) => { const w = document.getElementById('st-wrap'), r = w.getBoundingClientRect(); const old = w.querySelector('.pick'); if (old) old.remove(); const d = document.createElement('div'); d.className = 'pick'; d.style.left = Math.min(e.clientX - r.left, r.width - 190) + 'px'; d.style.top = Math.min(e.clientY - r.top, r.height - 170) + 'px'; d.innerHTML = `<small class="muted" style="padding:2px 10px">At ${F.inr(price)}</small><button data-act="stPick" data-k="buy" data-p="${price}">Buy limit</button><button data-act="stPick" data-k="sell" data-p="${price}">Sell limit</button><button data-act="stPick" data-k="alert" data-p="${price}">Set alert</button><button data-act="stPick" data-k="gtt" data-p="${price}">GTT buy</button><button data-act="stPick" data-k="x">Cancel</button>`; w.appendChild(d); } });
      chart.set(V.mkt.candles(sym, st.tf));
    },
    tick() { if (chart) { chart.o.lines = lines(); chart.set(V.mkt.candles(sym, st.tf)); } const d = document.getElementById('st-depth'); if (d) d.innerHTML = depthHtml(); const m = document.getElementById('st-my'); if (m) m.outerHTML = myPos(); },
    resize() { if (chart) chart.draw(); },
    unmount() { chart = null; },
    key(e) { if (V.SMAP[sym].idx) return; if (e.key === 'b' || e.key === 'B') V.orderpad.open({ id: sym, side: 'BUY' }); if (e.key === 's' || e.key === 'S') V.orderpad.open({ id: sym, side: 'SELL' }); },
  };
  V.actions.stTf = (d) => { st.tf = d.k; V.app.refresh(); };
  V.actions.stType = (d) => { st.type = d.k; V.app.refresh(); };
  V.actions.stInd = (d) => { st.ind[d.k] = !st.ind[d.k]; V.app.refresh(); };
  V.actions.stTab = (d) => { st.tab = d.k; V.app.refresh(); };
  V.actions.stPick = (d, el) => { const p = +d.p; el.closest('.pick').remove(); if (d.k === 'buy') V.orderpad.open({ id: sym, side: 'BUY', price: p }); else if (d.k === 'sell') V.orderpad.open({ id: sym, side: 'SELL', price: p }); else if (d.k === 'alert') { S.addAlert({ id: sym, op: p >= V.mkt.q(sym).ltp ? 'above' : 'below', val: p, note: 'Set from chart' }); V.toast(`<b>Alert set</b><br>${sym} ${p >= V.mkt.q(sym).ltp ? 'above' : 'below'} ${F.num(p)}`, 'ok'); V.app.refresh(); } else if (d.k === 'gtt') V.actions.stGtt({ id: sym, p }); };
  V.actions.fnoOpen = (d) => { V.fnoU = d.u; location.hash = '#/fno'; };

  // alert + GTT dialogs (shared)
  V.actions.stAlert = (d) => { const q = V.mkt.q(d.id); V.modal.open(`<div class="modal-h"><h2>Alert for ${d.id}</h2><button class="iconbtn" data-act="closeModal">${V.icon('x')}</button></div><div class="stack"><div class="small muted">Now ${F.inr(q.ltp)}</div><div class="g2"><label class="fld">When price is<select class="inp" id="al-op"><option value="above">Above</option><option value="below">Below</option></select></label><label class="fld">Price<input class="inp" id="al-val" type="number" step="0.05" value="${V.r2(q.ltp * 1.02)}" autofocus></label></div><label class="fld">Note to self (optional)<input class="inp" id="al-note" placeholder="Why does this level matter?"></label><button class="btn primary" data-act="alSave" data-id="${d.id}">Create alert</button></div>`); };
  V.actions.alSave = (d) => { const g = (i) => document.getElementById(i).value; S.addAlert({ id: d.id, op: g('al-op'), val: +g('al-val'), note: g('al-note') }); V.modal.close(); V.toast('<b>Alert created</b>', 'ok'); V.app.refresh(); };
  V.actions.stGtt = (d) => {
    const q = V.mkt.q(d.id), h = S.book().holdings.find((x) => x.s === d.id), oco = !!h && !d.p;
    V.modal.open(`<div class="modal-h"><h2>${oco ? 'Protect' : 'GTT order for'} ${d.id}</h2><button class="iconbtn" data-act="closeModal">${V.icon('x')}</button></div><div class="stack">
      ${ui.banner('info', oco ? 'A stop-loss and a target sit with Vega for up to a year. Whichever is hit first sells your shares and cancels the other (OCO).' : 'A GTT waits for your price for up to a year, then places the order — no need to watch the screen.')}
      <div class="small muted">Now ${F.inr(q.ltp)}${h ? ` · you hold ${h.qty} at ${F.inr(h.avg)}` : ''}</div>
      ${oco ? `<div class="g2"><label class="fld">Stop-loss trigger<input class="inp" id="gt-a" type="number" step="0.05" value="${V.r2(q.ltp * 0.92)}"></label><label class="fld">Target trigger<input class="inp" id="gt-b" type="number" step="0.05" value="${V.r2(q.ltp * 1.15)}"></label></div><label class="fld">Quantity to sell<input class="inp" id="gt-q" type="number" value="${h.qty}"></label>`
        : `<div class="g2"><label class="fld">Buy when price reaches<input class="inp" id="gt-a" type="number" step="0.05" value="${d.p || V.r2(q.ltp * 0.95)}"></label><label class="fld">Quantity<input class="inp" id="gt-q" type="number" value="1"></label></div>`}
      <button class="btn primary" data-act="gtSave" data-id="${d.id}" data-oco="${oco ? 1 : ''}">Create GTT</button></div>`);
  };
  V.actions.gtSave = (d) => { const g = (i) => +document.getElementById(i).value; const qty = g('gt-q'); if (!(qty > 0)) return; if (d.oco) S.addGtt({ id: d.id, side: 'SELL', qty, product: 'CNC', kind: 'oco', trig: g('gt-a'), trig2: g('gt-b') }); else S.addGtt({ id: d.id, side: 'BUY', qty, product: 'CNC', trig: g('gt-a') }); V.modal.close(); V.toast('<b>GTT created</b><br>Track it under Orders → GTT.', 'ok'); };
})();
